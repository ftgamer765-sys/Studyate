import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, summaryType } = await req.json();
    console.log('Received summarization request:', { textLength: text?.length, summaryType });
    
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    // Build system prompt based on summary type
    let systemPrompt = `You are an expert text summarizer helping students process their study materials.`;
    let userPrompt = '';

    switch (summaryType) {
      case 'brief':
        userPrompt = `Create a brief, concise summary (2-3 sentences) of the following text. Focus on the main idea:\n\n${text}`;
        break;
      case 'detailed':
        userPrompt = `Create a detailed, comprehensive summary of the following text. Include main points, supporting details, and examples:\n\n${text}`;
        break;
      case 'keypoints':
        userPrompt = `Extract 5-8 key points from the following text as bullet points. Each point should be clear and actionable:\n\n${text}`;
        break;
      case 'studyguide':
        userPrompt = `Create a study guide from the following text. Include:
1. Main concepts
2. Key definitions
3. Important facts to remember
4. Potential exam questions

Text:\n${text}`;
        break;
      default:
        userPrompt = `Summarize the following text:\n\n${text}`;
    }

    console.log('Calling Lovable AI Gateway with GPT-5...');
    
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'openai/gpt-5',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit exceeded. Please try again in a moment.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI usage limit reached. Please contact support.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI Gateway error: ${response.status}`);
    }

    const data = await response.json();
    console.log('AI response received successfully');
    
    const summary = data.choices?.[0]?.message?.content;
    
    if (!summary) {
      throw new Error('No summary generated');
    }

    // Extract key points from summary (split by lines starting with -, •, or numbers)
    const keyPoints = summary
      .split('\n')
      .filter((line: string) => 
        line.trim().match(/^[-•\d]/) || 
        (summaryType === 'keypoints' && line.trim().length > 0)
      )
      .map((line: string) => line.replace(/^[-•\d.)\s]+/, '').trim())
      .filter((point: string) => point.length > 0);

    return new Response(
      JSON.stringify({ 
        summary,
        keyPoints: keyPoints.length > 0 ? keyPoints : [summary]
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
    
  } catch (error) {
    console.error('Error in summarize-text:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error occurred' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
