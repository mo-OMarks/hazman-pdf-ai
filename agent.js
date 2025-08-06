require("dotenv").config();
const { queryKnowledgeBase, pdfSearch, extractForecastDateFromQuestion } = require("./kbTool");
const { StateGraph, END } = require("@langchain/langgraph");

const answerNode = async (state) => {
  const question = state.question;
  const answer = await queryKnowledgeBase(question);
  return { answer };
};

// Define a node that used the llm to extract a date from the question
const extractDateNode = async (state) => {
  const question = state.question;
  const forecastDate = await extractForecastDateFromQuestion(question);
  return { forecastDate };
};

const pdfNode = async (state) => {
  const forecastDate = state.forecastDate;
  const pdfResult = await pdfSearch(forecastDate);
  return { pdfResult };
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
// workflow.addNode("extractDateNode", extractDateNode);
// workflow.addNode("pdfNode", pdfNode);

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
