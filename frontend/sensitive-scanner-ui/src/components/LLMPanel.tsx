import { useState, useEffect } from 'react';
import {
  Card,
  Tabs,
  Form,
  Input,
  InputNumber,
  Switch,
  Button,
  Select,
  message,
  Spin,
  Space,
  Tag,
  Statistic,
  Row,
  Col,
  Modal,
  Alert,
  Divider,
  Tooltip,
} from 'antd';
import {
  ThunderboltOutlined,
  CloudServerOutlined,
  DatabaseOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ReloadOutlined,
  ClearOutlined,
  InfoCircleOutlined,
} from '@ant-design/icons';
import {
  getLLMConfigs,
  updateLLMConfig,
  setActiveProvider,
  testLLMProvider,
  testLLMWithConfig,
  getLLMModels,
  getLLMStats,
  resetLLMStats,
  clearLLMCache,
  LLMConfig,
  ModelInfo,
  TestResult,
} from '../services/api';

const { TabPane } = Tabs;
const { Option } = Select;
const { TextArea } = Input;

interface ProviderConfig {
  [key: string]: LLMConfig;
}

const LLMPanel = () => {
  const [loading, setLoading] = useState(false);
  const [configs, setConfigs] = useState<ProviderConfig>({});
  const [activeProvider, setActiveProviderState] = useState<string>('');
  const [models, setModels] = useState<Record<string, ModelInfo[]>>({});
  const [stats, setStats] = useState<any>(null);
  const [testModalVisible, setTestModalVisible] = useState(false);
  const [testingProvider, setTestingProvider] = useState<string>('');
  const [testResult, setTestResult] = useState<TestResult | null>(null);

  const [form] = Form.useForm();

  // 提供商显示名称映射
  const providerNames: Record<string, string> = {
    openai: 'OpenAI',
    claude: 'Claude',
    local: '本地模型 (Ollama)',
    deepseek: 'DeepSeek',
  };

  // 提供商图标映射
  const providerIcons: Record<string, any> = {
    openai: <ThunderboltOutlined />,
    claude: <CloudServerOutlined />,
    local: <DatabaseOutlined />,
    deepseek: <ThunderboltOutlined />,
  };

  useEffect(() => {
    loadConfigs();
    loadStats();
  }, []);

  const loadConfigs = async () => {
    setLoading(true);
    try {
      const data = await getLLMConfigs();
      setConfigs(data.configs);
      setActiveProviderState(data.active_provider);
      
      // 加载所有模型
      for (const provider of Object.keys(data.configs)) {
        try {
          const providerModels = await getLLMModels(provider);
          setModels(prev => ({ ...prev, [provider]: providerModels }));
        } catch (error) {
          console.error(`加载${provider}模型失败:`, error);
        }
      }
    } catch (error) {
      message.error('加载配置失败');
    } finally {
      setLoading(false);
    }
  };

  const loadStats = async () => {
    try {
      const statsData = await getLLMStats();
      setStats(statsData);
    } catch (error) {
      console.error('加载统计失败:', error);
    }
  };

  const handleUpdateConfig = async (provider: string, values: any) => {
    setLoading(true);
    try {
      await updateLLMConfig(provider, values);
      message.success('配置更新成功');
      await loadConfigs();
    } catch (error) {
      message.error('配置更新失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSetActive = async (provider: string) => {
    setLoading(true);
    try {
      await setActiveProvider(provider);
      message.success(`已激活 ${providerNames[provider]}`);
      await loadConfigs();
    } catch (error: any) {
      message.error(error.response?.data?.error || '设置激活提供商失败');
    } finally {
      setLoading(false);
    }
  };

  const handleTest = async (provider: string) => {
    setTestingProvider(provider);
    setTestModalVisible(true);
    setTestResult(null);

    try {
      const result = await testLLMProvider(provider);
      setTestResult(result);
      if (result.success) {
        message.success('连接测试成功');
      } else {
        message.error('连接测试失败');
      }
    } catch (error: any) {
      setTestResult({
        success: false,
        message: '连接测试失败',
        error: error.response?.data?.error || error.message,
        response_time: 0,
      });
    }
  };

  const handleResetStats = async () => {
    try {
      await resetLLMStats();
      message.success('统计已重置');
      await loadStats();
    } catch (error) {
      message.error('重置统计失败');
    }
  };

  const handleClearCache = async () => {
    try {
      await clearLLMCache();
      message.success('缓存已清空');
      await loadStats();
    } catch (error) {
      message.error('清空缓存失败');
    }
  };

  const renderProviderConfig = (provider: string, config: LLMConfig) => {
    return (
      <Card
        key={provider}
        title={
          <Space>
            {providerIcons[provider]}
            {providerNames[provider]}
            {activeProvider === provider && (
              <Tag color="green">激活中</Tag>
            )}
            {config.enabled ? (
              <Tag color="success">已启用</Tag>
            ) : (
              <Tag color="default">未启用</Tag>
            )}
          </Space>
        }
        extra={
          <Space>
            <Button
              type="link"
              onClick={() => handleTest(provider)}
              icon={<CheckCircleOutlined />}
            >
              测试连接
            </Button>
            {config.enabled && activeProvider !== provider && (
              <Button
                type="primary"
                size="small"
                onClick={() => handleSetActive(provider)}
              >
                设为激活
              </Button>
            )}
          </Space>
        }
        style={{ marginBottom: 16 }}
      >
        <Form
          layout="vertical"
          initialValues={config}
          onFinish={(values) => handleUpdateConfig(provider, values)}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="模型"
                name="model"
                tooltip="选择要使用的AI模型"
              >
                <Select
                  placeholder="选择模型"
                  showSearch
                  optionFilterProp="children"
                >
                  {models[provider]?.map((model) => (
                    <Option key={model.name} value={model.name}>
                      <Space>
                        {model.name}
                        <span style={{ fontSize: 12, color: '#999' }}>
                          {model.description}
                        </span>
                        {model.cost_per_1k > 0 && (
                          <Tag color="orange">${model.cost_per_1k}/1K tokens</Tag>
                        )}
                        {model.cost_per_1k === 0 && (
                          <Tag color="green">免费</Tag>
                        )}
                      </Space>
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label={
                  <Space>
                    API密钥
                    <Tooltip title="API密钥仅存储在服务器端，前端显示为脱敏状态">
                      <InfoCircleOutlined />
                    </Tooltip>
                  </Space>
                }
                name="api_key"
              >
                <Input.Password
                  placeholder={config.api_key_masked || "输入API密钥"}
                  autoComplete="off"
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                label="API地址"
                name="api_base"
                tooltip="API服务地址"
              >
                <Input placeholder="https://api.example.com/v1" />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="最大Tokens"
                name="max_tokens"
                tooltip="单次请求的最大token数量"
              >
                <InputNumber min={100} max={100000} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                label="Temperature"
                name="temperature"
                tooltip="控制输出的随机性，0-1之间，值越低越确定"
              >
                <InputNumber min={0} max={1} step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col span={8}>
              <Form.Item
                label="Top P"
                name="top_p"
                tooltip="核采样参数，控制输出多样性"
              >
                <InputNumber min={0} max={1} step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col span={8}>
              <Form.Item
                label="并发限制"
                name="concurrency_limit"
                tooltip="同时处理的最大请求数"
              >
                <InputNumber min={1} max={50} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                label="启用缓存"
                name="enable_cache"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>

            <Col span={8}>
              <Form.Item
                label="缓存TTL (秒)"
                name="cache_ttl"
                tooltip="缓存过期时间"
              >
                <InputNumber min={60} max={86400} style={{ width: '100%' }} />
              </Form.Item>
            </Col>

            <Col span={8}>
              <Form.Item
                label="启用提供商"
                name="enabled"
                valuePropName="checked"
              >
                <Switch />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={loading}>
                保存配置
              </Button>
              <Button onClick={() => form.resetFields()}>
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    );
  };

  const renderStats = () => {
    if (!stats) return null;

    const { usage_stats, cache_stats } = stats;

    return (
      <Card title="使用统计" style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={6}>
            <Statistic
              title="总请求数"
              value={usage_stats.total_requests}
              prefix={<ThunderboltOutlined />}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="缓存命中率"
              value={usage_stats.cache_hit_rate}
              suffix="%"
              precision={2}
              valueStyle={{ color: '#3f8600' }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="总Token消耗"
              value={usage_stats.total_tokens}
              prefix={<DatabaseOutlined />}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="总成本"
              value={usage_stats.total_cost}
              prefix="$"
              precision={4}
            />
          </Col>
        </Row>

        <Divider />

        <Row gutter={16}>
          <Col span={6}>
            <Statistic
              title="平均延迟"
              value={usage_stats.average_latency}
              suffix="秒"
              precision={3}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="失败请求"
              value={usage_stats.failed_requests}
              valueStyle={{ color: usage_stats.failed_requests > 0 ? '#cf1322' : '#3f8600' }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="缓存条目"
              value={cache_stats.active_entries}
              suffix={`/ ${cache_stats.total_entries}`}
            />
          </Col>
          <Col span={6}>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={handleResetStats}
              >
                重置统计
              </Button>
              <Button
                icon={<ClearOutlined />}
                onClick={handleClearCache}
              >
                清空缓存
              </Button>
            </Space>
          </Col>
        </Row>
      </Card>
    );
  };

  return (
    <Spin spinning={loading}>
      <div style={{ padding: '24px' }}>
        <Alert
          message="LLM大模型配置"
          description="配置多个LLM提供商，实现智能数据分析、敏感信息识别和自动标注功能。支持OpenAI、Claude和本地模型（Ollama）。"
          type="info"
          showIcon
          icon={<InfoCircleOutlined />}
          style={{ marginBottom: 16 }}
        />

        {renderStats()}

        <Tabs defaultActiveKey="openai">
          {Object.entries(configs).map(([provider, config]) => (
            <TabPane
              tab={
                <Space>
                  {providerIcons[provider]}
                  {providerNames[provider]}
                  {activeProvider === provider && <Tag color="green">激活</Tag>}
                </Space>
              }
              key={provider}
            >
              {renderProviderConfig(provider, config)}
            </TabPane>
          ))}
        </Tabs>

        <Modal
          title={`测试 ${providerNames[testingProvider]}`}
          open={testModalVisible}
          onCancel={() => setTestModalVisible(false)}
          footer={[
            <Button key="close" onClick={() => setTestModalVisible(false)}>
              关闭
            </Button>,
          ]}
        >
          {testResult ? (
            <div>
              <Alert
                message={testResult.success ? '连接成功' : '连接失败'}
                description={testResult.message}
                type={testResult.success ? 'success' : 'error'}
                showIcon
                icon={testResult.success ? <CheckCircleOutlined /> : <CloseCircleOutlined />}
                style={{ marginBottom: 16 }}
              />
              <Space direction="vertical" style={{ width: '100%' }}>
                <div>
                  <strong>响应时间:</strong> {testResult.response_time.toFixed(3)} 秒
                </div>
                {testResult.model && (
                  <div>
                    <strong>模型:</strong> {testResult.model}
                  </div>
                )}
                {testResult.tokens_used && (
                  <div>
                    <strong>Tokens使用:</strong> {testResult.tokens_used}
                  </div>
                )}
                {testResult.error && (
                  <div>
                    <strong>错误信息:</strong>
                    <pre style={{ marginTop: 8, padding: 8, background: '#f5f5f5', borderRadius: 4 }}>
                      {testResult.error}
                    </pre>
                  </div>
                )}
              </Space>
            </div>
          ) : (
            <div style={{ textAlign: 'center', padding: '40px 0' }}>
              <Spin size="large" />
              <p style={{ marginTop: 16 }}>正在测试连接...</p>
            </div>
          )}
        </Modal>
      </div>
    </Spin>
  );
};

export default LLMPanel;
