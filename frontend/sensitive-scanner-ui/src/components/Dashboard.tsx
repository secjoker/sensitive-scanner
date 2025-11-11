import React from 'react';
import { Card, Row, Col, Statistic, Tag } from 'antd';
import { 
  DatabaseOutlined, 
  WarningOutlined, 
  CheckCircleOutlined,
  FireOutlined,
  FileOutlined,
  FolderOutlined,
} from '@ant-design/icons';

interface DashboardProps {
  summary?: {
    total_columns?: number;
    risk_columns?: number;
    high_risk_columns?: number;
    total_rows?: number;
    average_score?: number;
    highest_risk_level?: string;
    total_files?: number;
    success_count?: number;
    error_count?: number;
    risk_count?: {
      critical: number;
      high: number;
      medium: number;
      low: number;
    };
  };
  filename?: string;
  fileType?: string;
  isBatch?: boolean;
}

const Dashboard: React.FC<DashboardProps> = ({ summary, filename, fileType, isBatch = false }) => {
  if (!summary) return null;

  const getRiskColor = (level?: string) => {
    switch (level) {
      case '极危': return '#f5222d';
      case '高危': return '#fa8c16';
      case '中危': return '#faad14';
      default: return '#52c41a';
    }
  };

  const getFileTypeColor = (type?: string) => {
    switch (type) {
      case 'csv': return 'green';
      case 'json': return 'blue';
      case 'excel': return 'orange';
      default: return 'default';
    }
  };

  return (
    <Card 
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span>扫描统计</span>
          {filename && (
            <>
              <Tag icon={<FileOutlined />} color={getFileTypeColor(fileType)}>
                {filename}
              </Tag>
              <Tag color="purple">{fileType?.toUpperCase()}</Tag>
            </>
          )}
          {isBatch && (
            <Tag icon={<FolderOutlined />} color="blue">批量扫描</Tag>
          )}
        </div>
      }
      bordered={false}
      style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
    >
      <Row gutter={[16, 16]}>
        {isBatch && summary.total_files !== undefined && (
          <>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Card hoverable style={{ borderTop: '3px solid #722ed1' }}>
                <Statistic
                  title="总文件数"
                  value={summary.total_files}
                  prefix={<FolderOutlined />}
                  valueStyle={{ color: '#722ed1' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Card hoverable style={{ borderTop: '3px solid #52c41a' }}>
                <Statistic
                  title="成功扫描"
                  value={summary.success_count}
                  prefix={<CheckCircleOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={8} lg={6}>
              <Card hoverable style={{ borderTop: '3px solid #f5222d' }}>
                <Statistic
                  title="扫描失败"
                  value={summary.error_count}
                  prefix={<WarningOutlined />}
                  valueStyle={{ color: '#f5222d' }}
                />
              </Card>
            </Col>
          </>
        )}
        
        <Col xs={24} sm={12} md={8} lg={6}>
          <Card hoverable style={{ borderTop: '3px solid #1890ff' }}>
            <Statistic
              title={isBatch ? "总风险列数" : "总列数"}
              value={summary.total_columns || 0}
              prefix={<DatabaseOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        
        <Col xs={24} sm={12} md={8} lg={6}>
          <Card hoverable style={{ borderTop: '3px solid #52c41a' }}>
            <Statistic
              title="总数据行数"
              value={summary.total_rows || 0}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 风险等级统计 */}
      {summary.risk_count && (
        <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
          <Col xs={24} sm={12} md={6}>
            <Card hoverable style={{ borderTop: '3px solid #f5222d' }}>
              <Statistic
                title="极危"
                value={summary.risk_count.critical}
                prefix={<FireOutlined />}
                valueStyle={{ color: '#f5222d' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card hoverable style={{ borderTop: '3px solid #fa8c16' }}>
              <Statistic
                title="高危"
                value={summary.risk_count.high}
                prefix={<WarningOutlined />}
                valueStyle={{ color: '#fa8c16' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card hoverable style={{ borderTop: '3px solid #faad14' }}>
              <Statistic
                title="中危"
                value={summary.risk_count.medium}
                prefix={<WarningOutlined />}
                valueStyle={{ color: '#faad14' }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card hoverable style={{ borderTop: '3px solid #52c41a' }}>
              <Statistic
                title="低危"
                value={summary.risk_count.low}
                prefix={<CheckCircleOutlined />}
                valueStyle={{ color: '#52c41a' }}
              />
            </Card>
          </Col>
        </Row>
      )}

      {/* 其他统计 */}
      {!isBatch && summary.average_score !== undefined && (
        <Row gutter={[16, 16]} style={{ marginTop: '16px' }}>
          <Col xs={24} sm={12}>
            <Card>
              <Statistic
                title="平均风险分数"
                value={summary.average_score.toFixed(2)}
                suffix="/ 100"
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
          
          <Col xs={24} sm={12}>
            <Card>
              <div>
                <div style={{ marginBottom: '8px', color: '#666' }}>最高风险等级</div>
                <div style={{ 
                  fontSize: '24px', 
                  fontWeight: 'bold',
                  color: getRiskColor(summary.highest_risk_level)
                }}>
                  {summary.highest_risk_level || '-'}
                </div>
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </Card>
  );
};

export default Dashboard;
