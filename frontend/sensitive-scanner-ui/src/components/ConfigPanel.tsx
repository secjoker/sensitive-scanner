import React, { useState, useEffect } from 'react';
import { Card, Slider, Button, Space, message } from 'antd';
import { SettingOutlined, SaveOutlined } from '@ant-design/icons';
import { getConfig, updateConfig, WeightConfig } from '../services/api';

const ConfigPanel: React.FC = () => {
  const [weights, setWeights] = useState<WeightConfig>({
    content_weight: 0.5,
    column_weight: 0.3,
    pattern_weight: 0.2,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const config = await getConfig();
      setWeights(config.weights);
    } catch (error) {
      console.error('加载配置失败:', error);
    }
  };

  const handleSave = async () => {
    // 验证权重总和为1
    const sum = weights.content_weight + weights.column_weight + weights.pattern_weight;
    if (Math.abs(sum - 1.0) > 0.01) {
      message.warning('权重总和必须为100%！');
      return;
    }

    setLoading(true);
    try {
      await updateConfig(weights);
      message.success('配置已保存！');
    } catch (error) {
      message.error('保存配置失败！');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setWeights({
      content_weight: 0.5,
      column_weight: 0.3,
      pattern_weight: 0.2,
    });
    message.info('已重置为默认配置');
  };

  return (
    <Card 
      title={
        <Space>
          <SettingOutlined />
          <span>评分权重配置</span>
        </Space>
      }
      bordered={false}
      style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
      extra={
        <Space>
          <Button onClick={handleReset}>重置</Button>
          <Button 
            type="primary" 
            icon={<SaveOutlined />}
            loading={loading}
            onClick={handleSave}
          >
            保存配置
          </Button>
        </Space>
      }
    >
      <Space direction="vertical" size="large" style={{ width: '100%' }}>
        <div>
          <div style={{ marginBottom: '8px' }}>
            <strong>内容特征权重：</strong>
            <span style={{ color: '#667eea', fontSize: '18px', marginLeft: '12px' }}>
              {(weights.content_weight * 100).toFixed(0)}%
            </span>
          </div>
          <Slider
            min={0}
            max={100}
            value={weights.content_weight * 100}
            onChange={(value) => setWeights({ ...weights, content_weight: value / 100 })}
            marks={{
              0: '0%',
              50: '50%',
              100: '100%'
            }}
          />
          <div style={{ color: '#999', fontSize: '12px' }}>
            基于正则、熵值、模式匹配的内容特征分析
          </div>
        </div>

        <div>
          <div style={{ marginBottom: '8px' }}>
            <strong>列名上下文权重：</strong>
            <span style={{ color: '#764ba2', fontSize: '18px', marginLeft: '12px' }}>
              {(weights.column_weight * 100).toFixed(0)}%
            </span>
          </div>
          <Slider
            min={0}
            max={100}
            value={weights.column_weight * 100}
            onChange={(value) => setWeights({ ...weights, column_weight: value / 100 })}
            marks={{
              0: '0%',
              30: '30%',
              100: '100%'
            }}
          />
          <div style={{ color: '#999', fontSize: '12px' }}>
            基于列名关键词匹配的语义分析
          </div>
        </div>

        <div>
          <div style={{ marginBottom: '8px' }}>
            <strong>数据模式权重：</strong>
            <span style={{ color: '#fa8c16', fontSize: '18px', marginLeft: '12px' }}>
              {(weights.pattern_weight * 100).toFixed(0)}%
            </span>
          </div>
          <Slider
            min={0}
            max={100}
            value={weights.pattern_weight * 100}
            onChange={(value) => setWeights({ ...weights, pattern_weight: value / 100 })}
            marks={{
              0: '0%',
              20: '20%',
              100: '100%'
            }}
          />
          <div style={{ color: '#999', fontSize: '12px' }}>
            基于唯一性比率和敏感值分布的模式分析
          </div>
        </div>

        <div style={{ 
          padding: '12px', 
          background: '#f5f5f5', 
          borderRadius: '4px',
          fontSize: '14px'
        }}>
          <strong>当前权重总和：</strong>
          <span style={{ 
            marginLeft: '12px',
            fontSize: '16px',
            color: Math.abs((weights.content_weight + weights.column_weight + weights.pattern_weight) - 1.0) < 0.01 ? '#52c41a' : '#f5222d'
          }}>
            {((weights.content_weight + weights.column_weight + weights.pattern_weight) * 100).toFixed(0)}%
          </span>
          {Math.abs((weights.content_weight + weights.column_weight + weights.pattern_weight) - 1.0) >= 0.01 && (
            <span style={{ marginLeft: '12px', color: '#f5222d' }}>
              （权重总和必须为100%）
            </span>
          )}
        </div>
      </Space>
    </Card>
  );
};

export default ConfigPanel;
