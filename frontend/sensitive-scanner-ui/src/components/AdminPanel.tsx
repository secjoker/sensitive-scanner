import React, { useEffect, useState } from 'react';
import { Table, Switch, InputNumber, Button, message, Space, Modal, Tag, Input, Tooltip } from 'antd';
import { ReloadOutlined, SearchOutlined, FilterOutlined, CheckCircleOutlined, StopOutlined } from '@ant-design/icons';
import {
  getAllPatterns,
  updatePattern,
  batchUpdatePatterns,
  reloadPatterns,
  getCategories,
  getStats,
  testPattern,
  RegexPattern,
  PatternStats,
} from '../services/api';

const AdminPanel: React.FC = () => {
  const [patterns, setPatterns] = useState<RegexPattern[]>([]);
  const [categories, setCategories] = useState<Record<string, string[]>>({});
  const [stats, setStats] = useState<PatternStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [testModalVisible, setTestModalVisible] = useState(false);
  const [testPattern, setTestPattern] = useState<RegexPattern | null>(null);
  const [testText, setTestText] = useState('');
  const [testResult, setTestResult] = useState<boolean | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [patternsData, categoriesData, statsData] = await Promise.all([
        getAllPatterns(),
        getCategories(),
        getStats(),
      ]);
      setPatterns(patternsData);
      setCategories(categoriesData);
      setStats(statsData);
      message.success('数据加载成功');
    } catch (error) {
      message.error('加载数据失败: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleReload = async () => {
    setLoading(true);
    try {
      const newStats = await reloadPatterns();
      setStats(newStats);
      await loadData();
      message.success('模式重新加载成功');
    } catch (error) {
      message.error('重新加载失败: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePattern = async (name: string, enabled: boolean) => {
    try {
      await updatePattern(name, { enabled });
      setPatterns(patterns.map(p => p.name === name ? { ...p, enabled } : p));
      message.success(`模式已${enabled ? '启用' : '禁用'}`);
    } catch (error) {
      message.error('更新失败: ' + (error as Error).message);
    }
  };

  const handleWeightChange = async (name: string, weight: number) => {
    try {
      await updatePattern(name, { weight });
      setPatterns(patterns.map(p => p.name === name ? { ...p, weight } : p));
      message.success('权重更新成功');
    } catch (error) {
      message.error('更新失败: ' + (error as Error).message);
    }
  };

  const handleBatchEnable = async (enabled: boolean) => {
    const filteredPatterns = getFilteredPatterns();
    const updates = filteredPatterns.map(p => ({
      name: p.name,
      updates: { enabled },
    }));

    try {
      await batchUpdatePatterns(updates);
      await loadData();
      message.success(`批量${enabled ? '启用' : '禁用'}成功`);
    } catch (error) {
      message.error('批量更新失败: ' + (error as Error).message);
    }
  };

  const handleTestPattern = async () => {
    if (!testPattern || !testText) {
      message.warning('请输入测试文本');
      return;
    }

    try {
      const result = await testPattern(testPattern.name, testText);
      setTestResult(result);
    } catch (error) {
      message.error('测试失败: ' + (error as Error).message);
    }
  };

  const getFilteredPatterns = () => {
    return patterns.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchText.toLowerCase());
      const matchCategory = filterCategory === 'all' || getCategoryForPattern(p.name) === filterCategory;
      return matchSearch && matchCategory;
    });
  };

  const getCategoryForPattern = (patternName: string): string => {
    for (const [category, patternNames] of Object.entries(categories)) {
      if (patternNames.includes(patternName)) {
        return category;
      }
    }
    return 'Unknown';
  };

  const columns = [
    {
      title: '模式名称',
      dataIndex: 'name',
      key: 'name',
      width: 250,
      render: (name: string, record: RegexPattern) => (
        <Space direction="vertical" size="small">
          <strong>{name}</strong>
          {record.falsePositives && <Tag color="orange">高误报</Tag>}
          {record.caseInsensitive && <Tag color="blue">忽略大小写</Tag>}
        </Space>
      ),
    },
    {
      title: '分类',
      key: 'category',
      width: 150,
      render: (_: any, record: RegexPattern) => (
        <Tag color="purple">{getCategoryForPattern(record.name)}</Tag>
      ),
    },
    {
      title: '正则表达式',
      dataIndex: 'regex',
      key: 'regex',
      ellipsis: true,
      width: 300,
      render: (regex: string) => (
        <Tooltip title={regex}>
          <code style={{ fontSize: '12px' }}>{regex.substring(0, 50)}...</code>
        </Tooltip>
      ),
    },
    {
      title: '示例',
      dataIndex: 'example',
      key: 'example',
      width: 200,
      ellipsis: true,
      render: (example: string) => (
        <Tooltip title={example}>
          <span style={{ fontSize: '12px', color: '#666' }}>
            {example && example.substring(0, 30)}...
          </span>
        </Tooltip>
      ),
    },
    {
      title: '权重',
      dataIndex: 'weight',
      key: 'weight',
      width: 120,
      render: (weight: number, record: RegexPattern) => (
        <InputNumber
          min={0}
          max={2}
          step={0.1}
          value={weight}
          onChange={(value) => handleWeightChange(record.name, value || 1)}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '状态',
      dataIndex: 'enabled',
      key: 'enabled',
      width: 100,
      render: (enabled: boolean, record: RegexPattern) => (
        <Switch
          checked={enabled}
          onChange={(checked) => handleTogglePattern(record.name, checked)}
          checkedChildren="启用"
          unCheckedChildren="禁用"
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: RegexPattern) => (
        <Button
          size="small"
          onClick={() => {
            setTestPattern(record);
            setTestModalVisible(true);
            setTestText('');
            setTestResult(null);
          }}
        >
          测试
        </Button>
      ),
    },
  ];

  const filteredPatterns = getFilteredPatterns();

  return (
    <div style={{ padding: '24px' }}>
      <h2>管理员配置面板</h2>

      {/* 统计信息 */}
      {stats && (
        <div style={{ marginBottom: '20px', display: 'flex', gap: '20px' }}>
          <Tag color="blue" style={{ padding: '8px 16px', fontSize: '14px' }}>
            总模式数: {stats.total_patterns}
          </Tag>
          <Tag color="green" style={{ padding: '8px 16px', fontSize: '14px' }}>
            <CheckCircleOutlined /> 已启用: {stats.enabled_patterns}
          </Tag>
          <Tag color="red" style={{ padding: '8px 16px', fontSize: '14px' }}>
            <StopOutlined /> 已禁用: {stats.disabled_patterns}
          </Tag>
          <Tag color="purple" style={{ padding: '8px 16px', fontSize: '14px' }}>
            分类数: {stats.categories}
          </Tag>
        </div>
      )}

      {/* 操作栏 */}
      <Space style={{ marginBottom: '16px' }}>
        <Input
          placeholder="搜索模式名称"
          prefix={<SearchOutlined />}
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          style={{ width: 200 }}
        />
        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          style={{ padding: '4px 12px', borderRadius: '4px', border: '1px solid #d9d9d9' }}
        >
          <option value="all">所有分类</option>
          {Object.keys(categories).map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>
        <Button onClick={() => handleBatchEnable(true)}>批量启用</Button>
        <Button onClick={() => handleBatchEnable(false)}>批量禁用</Button>
        <Button
          type="primary"
          icon={<ReloadOutlined />}
          onClick={handleReload}
          loading={loading}
        >
          重新加载
        </Button>
      </Space>

      {/* 模式表格 */}
      <Table
        columns={columns}
        dataSource={filteredPatterns}
        rowKey="name"
        loading={loading}
        pagination={{
          pageSize: 20,
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条记录`,
        }}
        scroll={{ x: 1500 }}
      />

      {/* 测试模态框 */}
      <Modal
        title={`测试模式: ${testPattern?.name}`}
        open={testModalVisible}
        onOk={handleTestPattern}
        onCancel={() => setTestModalVisible(false)}
        width={600}
      >
        <Space direction="vertical" style={{ width: '100%' }} size="large">
          <div>
            <strong>正则表达式:</strong>
            <pre style={{ background: '#f5f5f5', padding: '8px', borderRadius: '4px', marginTop: '8px' }}>
              {testPattern?.regex}
            </pre>
          </div>
          <div>
            <strong>测试文本:</strong>
            <Input.TextArea
              rows={4}
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              placeholder="输入要测试的文本..."
            />
          </div>
          {testResult !== null && (
            <div>
              <strong>匹配结果:</strong>
              <Tag color={testResult ? 'green' : 'red'} style={{ marginLeft: '8px', fontSize: '14px' }}>
                {testResult ? '✓ 匹配成功' : '✗ 不匹配'}
              </Tag>
            </div>
          )}
          {testPattern?.example && (
            <div>
              <strong>示例:</strong>
              <pre style={{ background: '#f0f7ff', padding: '8px', borderRadius: '4px', marginTop: '8px' }}>
                {testPattern.example}
              </pre>
            </div>
          )}
        </Space>
      </Modal>
    </div>
  );
};

export default AdminPanel;
