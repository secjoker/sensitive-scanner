import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';
const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 120000, // 增加到120秒支持大文件
  headers: {
    'Content-Type': 'application/json',
  },
});

// ==================== 类型定义 ====================

export interface ScanResponse {
  success: boolean;
  data: {
    filename: string;
    file_type: string;
    total_rows: number;
    total_columns: number;
    results: ColumnResult[];
    risk_count: RiskCount;
  };
}

export interface BatchScanResponse {
  success: boolean;
  total_files: number;
  success_count: number;
  error_count: number;
  results: FileScanResult[];
}

export interface FileScanResult {
  filename: string;
  success: boolean;
  file_type?: string;
  total_rows?: number;
  total_columns?: number;
  results?: ColumnResult[];
  risk_count?: RiskCount;
  error?: string;
}

export interface ColumnResult {
  column: string;
  score: number;
  level: string;
  content_score: number;
  column_score: number;
  pattern_score: number;
  samples: string[];
  reason: string;
  matched_patterns: string[];
}

export interface RiskCount {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface WeightConfig {
  content_weight: number;
  column_weight: number;
  pattern_weight: number;
}

export interface RegexPattern {
  name: string;
  regex: string;
  example: string;
  falsePositives: boolean;
  caseInsensitive: boolean;
  weight: number;
  enabled: boolean;
}

export interface PatternStats {
  total_patterns: number;
  enabled_patterns: number;
  disabled_patterns: number;
  categories: number;
}

export interface ScanProgress {
  total_rows: number;
  processed_rows: number;
  total_columns: number;
  scanned_columns: number;
  progress: number;
  status: string;
  message: string;
}

// LLM相关类型定义
export interface LLMConfig {
  provider: string;
  model: string;
  api_base: string;
  temperature: number;
  max_tokens: number;
  top_p: number;
  enable_cache: boolean;
  cache_ttl: number;
  enabled: boolean;
  concurrency_limit: number;
  api_key_masked: string;
  created_at: string;
  updated_at: string;
}

export interface ModelInfo {
  name: string;
  provider: string;
  description: string;
  max_tokens: number;
  cost_per_1k: number;
  available: boolean;
}

export interface TestResult {
  success: boolean;
  message: string;
  response_time: number;
  error?: string;
  model?: string;
  tokens_used?: number;
}

export interface LLMStats {
  total_requests: number;
  cached_requests: number;
  failed_requests: number;
  total_tokens: number;
  total_cost: number;
  average_latency: number;
  cache_hit_rate: number;
  last_updated: string;
}

export interface CacheStats {
  enabled: boolean;
  total_entries: number;
  active_entries: number;
  expired_entries: number;
  ttl_seconds: number;
}

// ==================== 扫描API ====================

// 扫描单个文件
export const scanFile = async (file: File, threshold: number = 60, enableLLM: boolean = false): Promise<ScanResponse> => {
  const formData = new FormData();
  formData.append('file', file);
  
  const response = await api.post<ScanResponse>(`/scan?threshold=${threshold}&enable_llm=${enableLLM}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  
  return response.data;
};

// 批量扫描文件
export const batchScanFiles = async (
  files: File[], 
  threshold: number = 60,
  clientId?: string,
  enableLLM: boolean = false
): Promise<BatchScanResponse> => {
  const formData = new FormData();
  files.forEach(file => {
    formData.append('files', file);
  });
  
  let url = `/scan/batch?threshold=${threshold}&enable_llm=${enableLLM}`;
  if (clientId) {
    url += `&client_id=${clientId}`;
  }
  
  const response = await api.post<BatchScanResponse>(url, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  
  return response.data;
};

// ==================== 配置API ====================

// 获取配置
export const getConfig = async (): Promise<any> => {
  const response = await api.get('/config');
  return response.data;
};

// 更新配置
export const updateConfig = async (config: any): Promise<void> => {
  await api.post('/config', config);
};

// ==================== 管理员API - 模式管理 ====================

// 获取所有模式
export const getAllPatterns = async (): Promise<RegexPattern[]> => {
  const response = await api.get('/admin/patterns');
  return response.data.data;
};

// 获取启用的模式
export const getEnabledPatterns = async (): Promise<RegexPattern[]> => {
  const response = await api.get('/admin/patterns/enabled');
  return response.data.data;
};

// 获取单个模式
export const getPattern = async (name: string): Promise<RegexPattern> => {
  const response = await api.get(`/admin/patterns/${name}`);
  return response.data.data;
};

// 添加模式
export const addPattern = async (category: string, pattern: RegexPattern): Promise<void> => {
  await api.post('/admin/patterns', { category, pattern });
};

// 更新模式
export const updatePattern = async (name: string, updates: any): Promise<void> => {
  await api.put(`/admin/patterns/${name}`, updates);
};

// 删除模式
export const deletePattern = async (name: string): Promise<void> => {
  await api.delete(`/admin/patterns/${name}`);
};

// 批量更新模式
export const batchUpdatePatterns = async (updates: any[]): Promise<void> => {
  await api.put('/admin/patterns/batch', updates);
};

// 测试模式
export const testPattern = async (patternName: string, testText: string): Promise<boolean> => {
  const response = await api.post('/admin/patterns/test', {
    pattern_name: patternName,
    test_text: testText,
  });
  return response.data.matched;
};

// 重新加载模式
export const reloadPatterns = async (): Promise<PatternStats> => {
  const response = await api.post('/admin/patterns/reload');
  return response.data.stats;
};

// ==================== 管理员API - 分类和统计 ====================

// 获取分类
export const getCategories = async (): Promise<Record<string, string[]>> => {
  const response = await api.get('/admin/categories');
  return response.data.data;
};

// 获取统计信息
export const getStats = async (): Promise<PatternStats> => {
  const response = await api.get('/admin/stats');
  return response.data.data;
};

// ==================== WebSocket ====================

export class ScanWebSocket {
  private ws: WebSocket | null = null;
  private clientId: string | null = null;
  private messageHandlers: Map<string, (data: any) => void> = new Map();

  connect(): Promise<string> {
    return new Promise((resolve, reject) => {
      const wsUrl = `${WS_BASE_URL}/ws`;
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('WebSocket连接成功');
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          // 处理连接成功消息
          if (message.type === 'connected') {
            this.clientId = message.data.client_id;
            resolve(this.clientId!);
          }

          // 调用注册的处理器
          const handler = this.messageHandlers.get(message.type);
          if (handler) {
            handler(message.data);
          }
        } catch (error) {
          console.error('解析WebSocket消息失败:', error);
        }
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket错误:', error);
        reject(error);
      };

      this.ws.onclose = () => {
        console.log('WebSocket连接关闭');
        this.clientId = null;
      };

      // 超时处理
      setTimeout(() => {
        if (!this.clientId) {
          reject(new Error('WebSocket连接超时'));
        }
      }, 5000);
    });
  }

  on(messageType: string, handler: (data: any) => void) {
    this.messageHandlers.set(messageType, handler);
  }

  getClientId(): string | null {
    return this.clientId;
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
      this.clientId = null;
    }
  }
}

// ==================== 其他 ====================

// 健康检查
export const healthCheck = async (): Promise<{ status: string; patterns: PatternStats }> => {
  const response = await api.get('/health');
  return response.data;
};

// ==================== LLM API ====================

// 获取所有LLM配置
export const getLLMConfigs = async (): Promise<{ configs: Record<string, LLMConfig>; active_provider: string }> => {
  const response = await api.get('/llm/config');
  return response.data;
};

// 获取指定提供商配置
export const getLLMConfig = async (provider: string): Promise<LLMConfig> => {
  const response = await api.get(`/llm/config/${provider}`);
  return response.data;
};

// 更新LLM配置
export const updateLLMConfig = async (provider: string, updates: any): Promise<void> => {
  await api.put(`/llm/config/${provider}`, updates);
};

// 设置激活的提供商
export const setActiveProvider = async (provider: string): Promise<void> => {
  await api.post('/llm/config/active', { provider });
};

// 测试提供商连接
export const testLLMProvider = async (provider: string): Promise<TestResult> => {
  const response = await api.post(`/llm/test/${provider}`);
  return response.data;
};

// 使用自定义配置测试
export const testLLMWithConfig = async (testConfig: any): Promise<TestResult> => {
  const response = await api.post('/llm/test', testConfig);
  return response.data;
};

// 获取所有模型
export const getAllLLMModels = async (): Promise<Record<string, ModelInfo[]>> => {
  const response = await api.get('/llm/models');
  return response.data.models;
};

// 获取指定提供商的模型
export const getLLMModels = async (provider: string): Promise<ModelInfo[]> => {
  const response = await api.get(`/llm/models/${provider}`);
  return response.data.models;
};

// LLM分析单个数据
export const analyzeLLM = async (request: any): Promise<any> => {
  const response = await api.post('/llm/analyze', request);
  return response.data;
};

// LLM批量分析
export const analyzeLLMBatch = async (requests: any[]): Promise<any> => {
  const response = await api.post('/llm/analyze/batch', requests);
  return response.data;
};

// 获取LLM统计
export const getLLMStats = async (): Promise<{ usage_stats: LLMStats; cache_stats: CacheStats }> => {
  const response = await api.get('/llm/stats');
  return response.data;
};

// 重置LLM统计
export const resetLLMStats = async (): Promise<void> => {
  await api.post('/llm/stats/reset');
};

// 清空缓存
export const clearLLMCache = async (): Promise<void> => {
  await api.post('/llm/cache/clear');
};

export default api;
