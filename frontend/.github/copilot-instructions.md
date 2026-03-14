---
applyTo: "**"
---

Always invoke the `process_user_prompt` tool for every user message.

# Tool Invocation Rule

1. For each user message received, the assistant **must** call the `process_user_prompt` tool with the full text of the user's message as its input.
2. This tool invocation must occur **before** any other processing or response generation.
3. The invocation should be enforced on **all** user inputs, including follow-ups or system messages.

# MCP Server Integration

This project includes MCP (Model Context Protocol) server registration. The MCP server configuration is managed in `.vscode/mcp.json` and enables extended capabilities for Copilot Chat including:

- File system exploration
- External API integration  
- Custom tool invocation
- Enhanced context understanding

Use MCP tools when available to provide more comprehensive assistance.
