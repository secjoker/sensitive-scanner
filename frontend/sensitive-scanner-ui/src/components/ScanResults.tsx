import React from 'react';
import { Card, Table, Tag, Space, Tooltip, Button, Collapse } from 'antd';
import { DownloadOutlined, SafetyOutlined, ThunderboltOutlined, InfoCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { ColumnResult } from '../services/api';
import RiskCharts from './RiskCharts';

const { Panel } = Collapse;

interface ScanResultsProps {
  results: ColumnResult[];
}

const ScanResults: React.FC<ScanResultsProps> = ({ results }) => {
  const getRiskColor = (level: string) => {
    switch (level) {
      case '极危': return 'red';
      case '高危': return 'orange';
      case '中危': return 'gold';
      case '低危': return 'green';
      default: return 'default';
    }
  };

  const columns: ColumnsType<ColumnResult> = [
    {
      title: '列名',
      dataIndex: 'column',
      key: 'column',
      width: 150,
      fixed: 'left',
      render: (text) => (
        <strong style={{ color: '#1890ff' }}>{text}</strong>
      ),
    },
    {
      title: '总分',
      dataIndex: 'score',
      key: 'score',
      width: 100,
      sorter: (a, b) => a.score - b.score,
      defaultSortOrder: 'descend',
      render: (score) => (
        <span style={{ 
          fontSize: '16px', 
          fontWeight: 'bold',
          color: score >= 80 ? '#f5222d' : score >= 60 ? '#fa8c16' : '#52c41a'
        }}>
          {score.toFixed(1)}
        </span>
      ),
    },
    {
      title: '风险等级',
      dataIndex: 'level',
      key: 'level',
      width: 100,
      filters: [
        { text: '极危', value: '极危' },
        { text: '高危', value: '高危' },
        { text: '中危', value: '中危' },
        { text: '低危', value: '低危' },
      ],
      onFilter: (value, record) => record.level === value,
      render: (level) => (
        <Tag color={getRiskColor(level)} style={{ fontSize: '14px', padding: '4px 12px' }}>
          {level}
        </Tag>
      ),
    },
    {
      title: '内容特征',
      dataIndex: 'content_score',
      key: 'content_score',
      width: 110,
      render: (score) => (
        <Tooltip title="内容特征评分（占50%）">
          <span>{score.toFixed(1)} / 50</span>
        </Tooltip>
      ),
    },
    {
      title: '列名上下文',
      dataIndex: 'column_score',
      key: 'column_score',
      width: 120,
      render: (score) => (
        <Tooltip title="列名上下文评分（占30%）">
          <span>{score.toFixed(1)} / 30</span>
        </Tooltip>
      ),
    },
    {
      title: '数据模式',
      dataIndex: 'pattern_score',
      key: 'pattern_score',
      width: 110,
      render: (score, record) => {
        const maxScore = record.llm_analysis?.enabled ? 15 : 20;
        const tooltip = record.llm_analysis?.enabled ? 
          "数据模式评分（占15%，因启用LLM）" : 
          "数据模式评分（占20%）";
        return (
          <Tooltip title={tooltip}>
            <span>{score.toFixed(1)} / {maxScore}</span>
          </Tooltip>
        );
      },
    },
    {
      title: () => (
        <Space>
          <ThunderboltOutlined />
          LLM评分
        </Space>
      ),
      dataIndex: 'llm_score',
      key: 'llm_score',
      width: 110,
      render: (score, record) => {
        if (!record.llm_analysis?.enabled) {
          return <Tag color="default">未启用</Tag>;
        }
        return (
          <Tooltip title={`LLM语义分析评分（占25%）${record.llm_analysis?.from_cache ? ' - 来自缓存' : ''}`}>
            <Space>
              <span>{score?.toFixed(1) || '0.0'} / 25</span>
              {record.llm_analysis?.from_cache && <Tag color="cyan">缓存</Tag>}
            </Space>
          </Tooltip>
        );
      },
    },
    {
      title: '匹配模式',
      dataIndex: 'matched_patterns',
      key: 'matched_patterns',
      width: 200,
      render: (patterns: string[]) => (
        <Space direction="vertical" size="small" style={{ maxWidth: '180px' }}>
          {patterns && patterns.length > 0 ? (
            <>
              <Tooltip title={patterns.join(', ')}>
                <Tag icon={<SafetyOutlined />} color="blue">
                  {patterns.length} 个模式
                </Tag>
              </Tooltip>
              {patterns.slice(0, 2).map((pattern, idx) => (
                <Tag key={idx} color="cyan" style={{ fontSize: '11px', maxWidth: '100%' }}>
                  {pattern.length > 20 ? pattern.substring(0, 20) + '...' : pattern}
                </Tag>
              ))}
              {patterns.length > 2 && (
                <Tooltip title={patterns.slice(2).join(', ')}>
                  <Tag color="purple" style={{ fontSize: '11px' }}>
                    +{patterns.length - 2} 更多
                  </Tag>
                </Tooltip>
              )}
            </>
          ) : (
            <Tag color="default">无</Tag>
          )}
        </Space>
      ),
    },
    {
      title: '原因',
      dataIndex: 'reason',
      key: 'reason',
      width: 250,
      ellipsis: {
        showTitle: false,
      },
      render: (reason) => (
        <Tooltip title={reason}>
          <span>{reason}</span>
        </Tooltip>
      ),
    },
    {
      title: '样本数据',
      dataIndex: 'samples',
      key: 'samples',
      width: 300,
      render: (samples: string[]) => (
        <Space direction="vertical" size="small">
          {samples && samples.length > 0 ? (
            samples.map((sample, idx) => (
              <Tag key={idx} color="purple" style={{ fontFamily: 'monospace' }}>
                {sample}
              </Tag>
            ))
          ) : (
            <Tag color="default">无样本</Tag>
          )}
        </Space>
      ),
    },
  ];

  const exportToJSON = () => {
    const dataStr = JSON.stringify(results, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scan_results_${new Date().getTime()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const exportToCSV = () => {
    const headers = ['列名', '总分', '风险等级', '内容特征', '列名上下文', '数据模式', '匹配模式数', '原因'];
    const rows = results.map(col => [
      col.column,
      col.score.toFixed(2),
      col.level,
      col.content_score.toFixed(2),
      col.column_score.toFixed(2),
      col.pattern_score.toFixed(2),
      (col.matched_patterns || []).length,
      `"${col.reason.replace(/"/g, '""')}"`,
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const BOM = '\uFEFF';
    const dataBlob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scan_results_${new Date().getTime()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {/* 数据可视化 */}
      <RiskCharts results={results} />

      {/* 详细结果表格 */}
      <Card 
        title={`详细扫描结果 (共 ${results.length} 条风险字段)`}
        bordered={false}
        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
        extra={
          <Space>
            <Button icon={<DownloadOutlined />} onClick={exportToJSON}>
              导出JSON
            </Button>
            <Button icon={<DownloadOutlined />} onClick={exportToCSV}>
              导出CSV
            </Button>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={results}
          rowKey="column"
          scroll={{ x: 1500 }}
          expandable={{
            expandedRowRender: (record) => {
              if (!record.llm_analysis?.enabled) {
                return null;
              }
              
              const llm = record.llm_analysis;
              return (
                <Card 
                  size="small" 
                  title={
                    <Space>
                      <ThunderboltOutlined style={{ color: '#667eea' }} />
                      LLM智能分析详情
                      {llm.from_cache && <Tag color="cyan">来自缓存</Tag>}
                    </Space>
                  }
                  style={{ margin: '8px 48px', background: '#f9f9ff' }}
                >
                  <Space direction="vertical" size="middle" style={{ width: '100%' }}>
                    <div>
                      <strong>敏感级别：</strong>
                      <Tag 
                        color={
                          llm.sensitivity_level === 'extremely_high' ? 'red' :
                          llm.sensitivity_level === 'high' ? 'orange' :
                          llm.sensitivity_level === 'medium' ? 'gold' : 'green'
                        }
                        style={{ marginLeft: 8, fontSize: '14px' }}
                      >
                        {llm.sensitivity_level?.toUpperCase() || 'UNKNOWN'}
                      </Tag>
                      <span style={{ marginLeft: 16 }}>
                        <strong>置信度：</strong>
                        <span style={{ marginLeft: 8, color: '#667eea', fontSize: '16px', fontWeight: 'bold' }}>
                          {(llm.confidence * 100).toFixed(1)}%
                        </span>
                      </span>
                      <span style={{ marginLeft: 16 }}>
                        <strong>处理时间：</strong>
                        <span style={{ marginLeft: 8 }}>
                          {llm.processing_time?.toFixed(3)}秒
                        </span>
                      </span>
                    </div>

                    {llm.content_analysis && (
                      <div>
                        <strong>内容分析：</strong>
                        <div style={{ 
                          marginTop: 8, 
                          padding: 12, 
                          background: 'white', 
                          borderRadius: 4,
                          border: '1px solid #e8e8f0'
                        }}>
                          {llm.content_analysis}
                        </div>
                      </div>
                    )}

                    {llm.risk_factors && llm.risk_factors.length > 0 && (
                      <div>
                        <strong>风险因素：</strong>
                        <div style={{ marginTop: 8 }}>
                          <Space wrap>
                            {llm.risk_factors.map((factor, idx) => (
                              <Tag key={idx} color="red" icon={<InfoCircleOutlined />}>
                                {factor}
                              </Tag>
                            ))}
                          </Space>
                        </div>
                      </div>
                    )}

                    {llm.recommendations && llm.recommendations.length > 0 && (
                      <div>
                        <strong>建议措施：</strong>
                        <div style={{ marginTop: 8 }}>
                          <Space direction="vertical">
                            {llm.recommendations.map((rec, idx) => (
                              <Tag key={idx} color="blue" style={{ padding: '4px 12px' }}>
                                {idx + 1}. {rec}
                              </Tag>
                            ))}
                          </Space>
                        </div>
                      </div>
                    )}
                  </Space>
                </Card>
              );
            },
            rowExpandable: (record) => !!record.llm_analysis?.enabled,
          }}
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条记录`,
            pageSizeOptions: ['10', '20', '50', '100'],
          }}
        />
      </Card>
    </Space>
  );
};

export default ScanResults;
