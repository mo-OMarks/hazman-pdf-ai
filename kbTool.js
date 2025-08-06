require("dotenv").config();
const {
  BedrockAgentRuntimeClient,
  RetrieveAndGenerateCommand,
} = require("@aws-sdk/client-bedrock-agent-runtime");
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

const client = new BedrockAgentRuntimeClient({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    sessionToken: process.env.AWS_SESSION_TOKEN, // Add this for temporary credentials
  },
  requestHandler: new NodeHttpHandler({
    httpsAgent: proxyAgent,
    httpAgent: proxyAgent,
  }),
});

async function pdfSearch(forecastDate) {
  console.log("Searching PDF for forecast date:", forecastDate);
  try {
    // Implement PDF search logic here
  } catch (error) {
    console.error("Error searching PDF:", error);
    throw error;
  }
}

async function extractForecastDateFromQuestion(question) {
  console.log("Extracting forecast date from question:", question);
  // Implement date extraction logic here
  const forecastDate = "2023-10-01"; // Placeholder for actual date extraction logic
  return forecastDate;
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
    const response = await client.send(command);
    return response.output.text;
  } catch (error) {
    console.error("Error querying knowledge base:", error);
    throw error;
  }
}

module.exports = { queryKnowledgeBase };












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

