require("dotenv").config();
const { intelligentWeatherQuery } = require("./kbTool"); // Updated import
const { StateGraph, END } = require("@langchain/langgraph");

const answerNode = async (state) => {
  const question = state.question;
  console.log(`\n🤖 Processing question: "${question}"`);
  
  try {
    // Use the intelligent weather query function
    const answer = await intelligentWeatherQuery(question);
    console.log("✅ Successfully generated answer");
    return { answer };
  } catch (error) {
    console.error("❌ Error in answer node:", error);
    return { 
      answer: `I'm sorry, I encountered an error while processing your weather question: ${error.message}` 
    };
  }
};

// Create a StateGraph
const workflow = new StateGraph({
  channels: {
    question: null,
    answer: null,
  },
});

// Add nodes
workflow.addNode("queryNode", answerNode);

// Set entry point
workflow.setEntryPoint("queryNode");

// Add edge to END
workflow.addEdge("queryNode", END);

// Compile the graph
const graph = workflow.compile();

async function runAgent(question) {
  console.log(`\n🚀 Starting weather agent for: "${question}"`);
  try {
    const result = await graph.invoke({ question });
    console.log("✅ Agent completed successfully");
    return result.answer;
  } catch (error) {
    console.error("❌ Agent failed:", error);
    return `I'm sorry, I couldn't process your request: ${error.message}`;
  }
}

module.exports = { runAgent };
