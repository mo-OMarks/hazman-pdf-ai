require("dotenv").config();
const { queryKnowledgeBase } = require("./kbTool");
const { StateGraph, END } = require("@langchain/langgraph");

const answerNode = async (state) => {
  const question = state.question;
  const answer = await queryKnowledgeBase(question);
  return { answer };
};

// Create a StateGraph
const workflow = new StateGraph({
  channels: {
    question: null,
    answer: null,
  },
});

// Add nodes - using "queryNode" instead of "answer" to avoid conflict
workflow.addNode("queryNode", answerNode);

// Set entry point
workflow.setEntryPoint("queryNode");

// Add edge to END
workflow.addEdge("queryNode", END);

// Compile the graph
const graph = workflow.compile();

async function runAgent(question) {
  const result = await graph.invoke({ question });
  return result.answer;
}

module.exports = { runAgent };
