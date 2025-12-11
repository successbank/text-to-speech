# PDF Reader MCP Server - Setup Documentation

## Overview
This document provides complete documentation for setting up and using the PDF Reader MCP (Model Context Protocol) server with Claude Code.

## What is MCP?
Model Context Protocol (MCP) is a standard that allows Claude to connect to external tools and data sources. The PDF Reader MCP server enables Claude to read and analyze PDF files.

## Installation Summary

### Package Installation
- **Package**: `@sylphx/pdf-reader-mcp` (version 1.3.0)
- **Installed**: ✓ Confirmed in `node_modules`
- **Installation Method**: npm install

### MCP Server Configuration
- **Configuration File**: `~/.claude.json`
- **Scope**: User (available across all projects)
- **Status**: ✓ Connected

## Configuration Details

The MCP server has been configured with the following settings:

```json
{
  "mcpServers": {
    "pdf-reader-mcp": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@sylphx/pdf-reader-mcp"],
      "env": {}
    }
  }
}
```

### Configuration Explanation
- **type**: `stdio` - Standard input/output communication
- **command**: `npx` - Node Package Execute (zero-install approach)
- **args**: `["-y", "@sylphx/pdf-reader-mcp"]` - Auto-confirm and run package
- **env**: `{}` - No environment variables required

## How to Use

### Basic Usage
Once configured, you can ask Claude to read PDF files:

```bash
# Example prompts:
"Please read the PDF file at /path/to/document.pdf and summarize it"
"Extract all text from sample.pdf"
"Analyze the structure of report.pdf"
```

### Advanced Usage

#### Optional: Set Working Directory
If you work with PDFs in a specific directory, you can configure a working directory:

```json
{
  "mcpServers": {
    "pdf-reader-mcp": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@sylphx/pdf-reader-mcp"],
      "cwd": "/path/to/your/documents"
    }
  }
}
```

## Verification Commands

### Check MCP Server Status
```bash
# List all configured MCP servers
claude mcp list

# Get details about the PDF Reader server
claude mcp get pdf-reader-mcp
```

### Expected Output
```
pdf-reader-mcp: npx -y @sylphx/pdf-reader-mcp - ✓ Connected
```

## Troubleshooting

### Server Not Connecting
1. Verify package installation: `npm list @sylphx/pdf-reader-mcp`
2. Check server status: `claude mcp list`
3. Restart Claude Code completely

### Permission Issues
If you encounter permission issues:
1. Check file permissions on PDF files
2. Verify the working directory is accessible
3. Review Claude Code's permission settings in `.claude/settings.local.json`

### Remove/Reinstall Server
To remove the MCP server:
```bash
claude mcp remove "pdf-reader-mcp" -s user
```

To reinstall:
```bash
claude mcp add --transport stdio pdf-reader-mcp --scope user -- npx -y @sylphx/pdf-reader-mcp
```

## Configuration Scopes

### Available Scopes
1. **User Scope** (Current Configuration)
   - Location: `~/.claude.json`
   - Availability: All projects
   - Best for: Personal tools used across projects

2. **Project Scope**
   - Location: `.mcp.json` (in project root)
   - Availability: Current project, shared with team
   - Best for: Project-specific tools

3. **Local Scope**
   - Location: `.mcp.json` (project-specific, user-private)
   - Availability: Current project only
   - Best for: Private project configurations

## Features

The PDF Reader MCP server provides:
- **Text Extraction**: Extract all text content from PDFs
- **Metadata Reading**: Access PDF metadata and properties
- **Image Extraction**: Extract images from PDF files
- **Production-Ready**: 94%+ test coverage
- **High Performance**: 5-10x faster with parallel processing
- **Y-coordinate Ordering**: Maintains proper content order

## Technical Details

### System Requirements
- Node.js (installed via nvm or system package manager)
- npx (comes with npm 5.2+)
- Claude Code version 2.0+

### Communication Protocol
- **Transport**: stdio (Standard Input/Output)
- **Format**: JSON-RPC
- **Status**: Connected and operational

## Additional Resources

- **GitHub Repository**: https://github.com/sylphxltd/pdf-reader-mcp
- **Claude Code MCP Documentation**: https://code.claude.com/docs/en/mcp
- **MCP Protocol Specification**: https://modelcontextprotocol.io

## Configuration History

### Installation Date
November 13, 2025

### Configuration Method
CLI command used:
```bash
claude mcp add --transport stdio pdf-reader-mcp --scope user -- npx -y @sylphx/pdf-reader-mcp
```

### Verification
- Package version: 1.3.0
- Server status: Connected
- Configuration file: Modified successfully

## Next Steps

1. **Test the Server**: Place a PDF file in your working directory and ask Claude to read it
2. **Explore Features**: Try different PDF operations (text extraction, metadata, images)
3. **Optimize Configuration**: Adjust working directory if needed
4. **Share Configuration**: If working in a team, consider project-scope configuration

## Notes

- The server runs on-demand (no persistent process)
- Uses npx for zero-installation convenience
- Configured at user scope for maximum availability
- No API keys or authentication required
- Works with all PDF versions
