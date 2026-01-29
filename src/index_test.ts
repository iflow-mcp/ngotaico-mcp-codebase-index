#!/usr/bin/env node
// src/index_test.ts - 测试模式，跳过Qdrant初始化
import { config } from 'dotenv';
import { CodebaseIndexMCPServer } from './mcp/server.js';

config();

// 创建测试服务器实例
const server = new CodebaseIndexMCPServer({
    repoPath: process.env.REPO_PATH || process.cwd(),
    codebaseMemoryPath: process.env.MEMORY_FILE_PATH || './memory',
    qdrant: {
        url: process.env.QDRANT_URL || 'https://test.qdrant.io',
        apiKey: process.env.QDRANT_API_KEY || 'test_key',
        collectionName: process.env.QDRANT_COLLECTION || 'codebase'
    },
    embedding: {
        apiKey: process.env.GEMINI_API_KEY || 'test_key',
        model: process.env.EMBEDDING_MODEL || 'text-embedding-004',
        dimension: parseInt(process.env.EMBEDDING_DIMENSION || '768')
    },
    watchMode: false,  // 测试模式禁用watch模式
    batchSize: 50,
    ignorePaths: [
        '.git', '.venv', 'node_modules', '__pycache__',
        '.env', 'build', 'dist', '.next', 'target',
        'vendor', 'coverage', '.pytest_cache',
        '.fvm', '.dart_tool', 'ios/Pods', 'android/.gradle'
    ],
    promptEnhancement: false  // 测试模式禁用提示增强
});

// 拦截Qdrant初始化和后台索引
const originalStart = server['start'].bind(server);
server['start'] = async () => {
    // 跳过Qdrant初始化
    server['vectorStore'] = null as any;
    
    // 直接启动MCP服务器（不等待Qdrant）
    const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
    const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
    
    const transport = new StdioServerTransport();
    await server['server'].connect(transport);
    console.log('[MCP Test Mode] Server started (Qdrant skipped)');
    
    // 不启动后台索引
};

server.start().catch(console.error);