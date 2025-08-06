require("dotenv").config();
const fs = require("fs");
const pdfParse = require("pdf-parse");
const {
  BedrockAgentRuntimeClient,
  RetrieveAndGenerateCommand,
} = require("@aws-sdk/client-bedrock-agent-runtime");
const { BedrockRuntimeClient, InvokeModelCommand } = require("@aws-sdk/client-bedrock-runtime");
const { HttpsProxyAgent } = require("https-proxy-agent");
const { NodeHttpHandler } = require("@smithy/node-http-handler");

// Configure proxy
const proxyUrl = "http://webproxy-cloud.metoffice.gov.uk:8082";
const proxyAgent = new HttpsProxyAgent(proxyUrl);

// Debug credentials
console.log("AWS Config Check:");
console.log("Region:", process.env.AWS_REGION ? "✓ Set" : "✗ Missing");
console.log("Access Key ID:", process.env.AWS_ACCESS_KEY_ID ? `✓ Set (${process.env.AWS_ACCESS_KEY_ID.substring(0, 8)}...)` : "✗ Missing");
console.log("Secret Key:", process.env.AWS_SECRET_ACCESS_KEY ? "✓ Set" : "✗ Missing");
console.log("Session Token:", process.env.AWS_SESSION_TOKEN ? "✓ Set" : "✗ Missing (Required for ASIA keys!)");
console.log("Knowledge Base ID:", process.env.KNOWLEDGE_BASE_ID ? "✓ Set" : "✗ Missing");
console.log("Bedrock Model ARN:", process.env.BEDROCK_MODEL_ARN ? "✓ Set" : "✗ Missing");

const agentClient = new BedrockAgentRuntimeClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN,
  },
  requestHandler: new NodeHttpHandler({
    httpsAgent: proxyAgent,
    httpAgent: proxyAgent,
  }),
});

const bedrockClient = new BedrockRuntimeClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN,
  },
  requestHandler: new NodeHttpHandler({
    httpsAgent: proxyAgent,
    httpAgent: proxyAgent,
  }),
});

// Enhanced date extraction using Claude
async function extractForecastDateFromQuestion(question) {
  console.log("Extracting forecast date from question:", question);
  try {
    const prompt = `Extract the date or day reference from this weather question. Return only the date in YYYY-MM-DD format, or if it's a relative day (like "today", "tomorrow", "Wednesday"), convert it to the actual date assuming today is ${new Date().toISOString().split('T')[0]}.

Question: "${question}"

If multiple dates are mentioned, return an array of dates in YYYY-MM-DD format.
If no specific date is mentioned, return the value "general".
If it mentions a day of the week, calculate the next occurrence of that day.

Date:`;

    const input = {
      modelId: "amazon.nova-pro-v1:0",
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify({
        // Nova Pro uses the messages format
        messages: [
          {
            role: "user",
            // Note: The content itself is an array of objects
            content: [
              {
                text: prompt,
              },
            ],
          },
        ],
      }),
    };

    const command = new InvokeModelCommand(input);
    const response = await bedrockClient.send(command);
     const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    console.log("RAW RESPONSE BODY:", JSON.stringify(responseBody, null, 2));


    const extractedDate = responseBody.output.message.content[0].text.trim();
    
    console.log("Extracted date:", extractedDate);
    return extractedDate;
  } catch (error) {
    console.error("Error extracting date:", error);
    return "general";
  }
}

// Enhanced PDF search with date-specific queries
async function pdfSearch(forecastDates, originalQuery) {
  console.log("Searching PDF for forecast dates:", forecastDates);
  try {
    // Create a more specific query based on the date
    let enhancedQuery = originalQuery;
    
    if (forecastDates !== "general") {
      enhancedQuery = `Weather forecast for ${forecastDates}. ${originalQuery}`;
    }
    
    // If you have specific PDF search logic, implement it here
    // For now, we'll use the knowledge base with the enhanced query
    const result = await queryKnowledgeBase(enhancedQuery);
    return result;
  } catch (error) {
    console.error("Error searching PDF:", error);
    throw error;
  }
}

async function searchPDF(question, forecastDates) {
  console.log("Extracting forecast data from pdf:", question);
  // read file into buffer
const pdfText = await extractTextFromPDF("HazCentreCommentary_20250806130004.pdf");


  try {
    const prompt = `Extract the data in relation to the users question from the PDF for the specified forecast dates.

Question: "${question}"
forecastDates: ${forecastDates}
PDF Content: ${pdfText}

Only use information in the PDF to answer the question.
Do not make up any information please.
If a city is mentioned, make a judgement on where a city is located geographically in the uk (specifically region) based on the context of the question and the PDF content.

`;

    const input = {
      modelId: "amazon.nova-pro-v1:0",
      contentType: "application/json",
      accept: "application/json",
      body: JSON.stringify({
        // Nova Pro uses the messages format
        messages: [
          {
            role: "user",
            // Note: The content itself is an array of objects
            content: [
              {
                text: prompt,
              },
            ],
          },
        ],
      }),
    };

    const command = new InvokeModelCommand(input);
    const response = await bedrockClient.send(command);
     const responseBody = JSON.parse(new TextDecoder().decode(response.body));
    console.log("RAW RESPONSE BODY:", JSON.stringify(responseBody, null, 2));


    const extractedDate = responseBody.output.message.content[0].text.trim();
    
    console.log("Extracted date:", extractedDate);
    return extractedDate;
  } catch (error) {
    console.error("Error extracting date:", error);
    return "general";
  }
}

async function extractTextFromPDF(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return data.text;
}
async function queryKnowledgeBase(query) {
  console.log("Querying knowledge base:", query);
  try {
    const input = {
      input: { text: query },
      retrieveAndGenerateConfiguration: {
        type: "KNOWLEDGE_BASE",
        knowledgeBaseConfiguration: {
          knowledgeBaseId: process.env.KNOWLEDGE_BASE_ID,
          modelArn: process.env.BEDROCK_MODEL_ARN,
          retrievalConfiguration: {
            vectorSearchConfiguration: {
              numberOfResults: 5,
            },
          },
          generationConfiguration: {
          },
        },
      },
    };

    console.log("Connecting through proxy:", proxyUrl);
    const command = new RetrieveAndGenerateCommand(input);
    const response = await agentClient.send(command);
    return response.output.text;
  } catch (error) {
    console.error("Error querying knowledge base:", error);
    throw error;
  }
}

// Enhanced main query function that uses date extraction and PDF search
async function intelligentWeatherQuery(query) {
  try {
    // First, extract the date from the question
    const forecastDate = await extractForecastDateFromQuestion(query);
    
    // Then search for relevant information
    let result;
    if (forecastDate !== "general") {
      console.log(`Performing date-specific search for: ${forecastDate}`);
      result = await searchPDF(query, forecastDate);
    } else {
      console.log("Performing general weather query");
      result = await queryKnowledgeBase(query);
    }
    
    return result;
  } catch (error) {
    console.error("Error in intelligent weather query:", error);
    throw error;
  }
}

module.exports = { 
  queryKnowledgeBase, 
  extractForecastDateFromQuestion, 
  pdfSearch,
  intelligentWeatherQuery 
};












// require("dotenv").config();
// const {
//   BedrockAgentRuntimeClient,
//   RetrieveAndGenerateCommand,
// } = require("@aws-sdk/client-bedrock-agent-runtime");

// const client = new BedrockAgentRuntimeClient({
//   region: process.env.AWS_REGION,
// });

// async function queryKnowledgeBase(query) {
//   const input = {
//     knowledgeBaseId: process.env.KNOWLEDGE_BASE_ID,
//     input: { text: query },
//     retrieveAndGenerateConfiguration: {
//       type: "KNOWLEDGE_BASE",
//       knowledgeBaseConfiguration: {
//         retrievalConfiguration: {
//           vectorSearchConfiguration: {
//             numberOfResults: 5,
//           },
//         },
//         generationConfiguration: {
//           modelArn: process.env.BEDROCK_MODEL_ARN,
//         },
//       },
//     },
//   };

//   const command = new RetrieveAndGenerateCommand(input);
//   const response = await client.send(command);
//   return response.output.text;
// }

// module.exports = { queryKnowledgeBase };

