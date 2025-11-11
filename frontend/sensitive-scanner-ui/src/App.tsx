import { useState } from 'react';
import { Layout, theme, ConfigProvider, message, Tabs } from 'antd';
import { DatabaseOutlined, SettingOutlined, ControlOutlined, ThunderboltOutlined } from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';
import FileUpload from './components/FileUpload';
import ScanResults from './components/ScanResults';
import Dashboard from './components/Dashboard';
import ConfigPanel from './components/ConfigPanel';
import AdminPanel from './components/AdminPanel';
import LLMPanel from './components/LLMPanel';
import { ScanResponse, BatchScanResponse, RiskCount } from './services/api';
import './App.css';

const { Header, Content, Footer } = Layout;
const { TabPane } = Tabs;

function App() {
  const [scanResults, setScanResults] = useState<ScanResponse | null>(null);
  const [batchResults, setBatchResults] = useState<BatchScanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('scan');
  const [messageApi, contextHolder] = message.useMessage();

  const {
    token: { colorBgContainer, borderRadiusLG },
  } = theme.useToken();

  const handleScanComplete = (results: ScanResponse | BatchScanResponse) => {
    if ('data' in results) {
      // 单文件扫描结果
      setScanResults(results as ScanResponse);
      setBatchResults(null);
      messageApi.success('扫描完成！');
    } else {
      // 批量扫描结果
      setBatchResults(results as BatchScanResponse);
      setScanResults(null);
      messageApi.success(`批量扫描完成：成功 ${results.success_count} 个，失败 ${results.error_count} 个`);
    }
  };

  const handleScanError = (error: string) => {
    messageApi.error(error);
  };

  // 计算批量扫描的总体统计
  const getBatchSummary = () => {
    if (!batchResults) return null;

    let totalRiskColumns = 0;
    let totalHighRiskColumns = 0;
    const riskCount: RiskCount = { critical: 0, high: 0, medium: 0, low: 0 };

    batchResults.results.forEach(result => {
      if (result.success && result.risk_count) {
        riskCount.critical += result.risk_count.critical;
        riskCount.high += result.risk_count.high;
        riskCount.medium += result.risk_count.medium;
        riskCount.low += result.risk_count.low;
        totalRiskColumns += (result.results?.length || 0);
        totalHighRiskColumns += result.risk_count.critical + result.risk_count.high;
      }
    });

    return {
      total_columns: totalRiskColumns,
      risk_columns: totalRiskColumns,
      high_risk_columns: totalHighRiskColumns,
      total_rows: batchResults.results.reduce((sum, r) => sum + (r.total_rows || 0), 0),
      total_files: batchResults.total_files,
      success_count: batchResults.success_count,
      error_count: batchResults.error_count,
      risk_count: riskCount,
    };
  };

  return (
    <ConfigProvider locale={zhCN}>
      {contextHolder}
      <Layout style={{ minHeight: '100vh' }}>
        <Header style={{ 
          background: colorBgContainer,
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          position: 'sticky',
          top: 0,
          zIndex: 100,
        }}>
          <div style={{ 
            fontSize: '24px', 
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginRight: '24px'
          }}>
            智能敏感信息筛选工具
          </div>
          <div style={{ 
            flex: 1,
            fontSize: '14px',
            color: '#666'
          }}>
            216+正则模式 | LLM智能分析 | Excel支持 | 实时进度 | 批量处理
          </div>
        </Header>

        <Content style={{ padding: '24px', background: '#f5f5f5' }}>
          <div style={{ 
            maxWidth: '1600px',
            margin: '0 auto'
          }}>
            <Tabs 
              activeKey={activeTab} 
              onChange={setActiveTab}
              size="large"
              items={[
                {
                  key: 'scan',
                  label: (
                    <span>
                      <DatabaseOutlined />
                      文件扫描
                    </span>
                  ),
                  children: (
                    <>
                      {/* 统计仪表板 - 单文件 */}
                      {scanResults && (
                        <div style={{ marginBottom: '24px' }}>
                          <Dashboard 
                            summary={scanResults.data ? {
                              total_columns: scanResults.data.total_columns,
                              risk_columns: scanResults.data.results.length,
                              high_risk_columns: scanResults.data.risk_count.critical + scanResults.data.risk_count.high,
                              total_rows: scanResults.data.total_rows,
                              average_score: scanResults.data.results.reduce((sum, r) => sum + r.score, 0) / (scanResults.data.results.length || 1),
                              highest_risk_level: scanResults.data.risk_count.critical > 0 ? '极危' : 
                                                  scanResults.data.risk_count.high > 0 ? '高危' :
                                                  scanResults.data.risk_count.medium > 0 ? '中危' : '低危',
                            } : undefined}
                            filename={scanResults.data?.filename}
                            fileType={scanResults.data?.file_type}
                          />
                        </div>
                      )}

                      {/* 统计仪表板 - 批量 */}
                      {batchResults && (
                        <div style={{ marginBottom: '24px' }}>
                          <Dashboard 
                            summary={getBatchSummary()}
                            isBatch={true}
                          />
                        </div>
                      )}

                      {/* 文件上传区域 */}
                      <div style={{ marginBottom: '24px' }}>
                        <FileUpload
                          onScanComplete={handleScanComplete}
                          onScanError={handleScanError}
                          loading={loading}
                          setLoading={setLoading}
                        />
                      </div>

                      {/* 扫描结果 - 单文件 */}
                      {scanResults && scanResults.data && (
                        <ScanResults results={scanResults.data.results} />
                      )}

                      {/* 扫描结果 - 批量 */}
                      {batchResults && (
                        <div style={{ marginTop: '24px' }}>
                          <Tabs
                            type="card"
                            items={batchResults.results.map((result, index) => ({
                              key: result.filename,
                              label: (
                                <span>
                                  {result.filename}
                                  {result.success ? 
                                    <span style={{ color: '#52c41a', marginLeft: '8px' }}>✓</span> :
                                    <span style={{ color: '#ff4d4f', marginLeft: '8px' }}>✗</span>
                                  }
                                </span>
                              ),
                              children: result.success && result.results ? (
                                <ScanResults results={result.results} />
                              ) : (
                                <div style={{ padding: '20px', color: '#ff4d4f' }}>
                                  扫描失败: {result.error}
                                </div>
                              ),
                            }))}
                          />
                        </div>
                      )}
                    </>
                  ),
                },
                {
                  key: 'config',
                  label: (
                    <span>
                      <SettingOutlined />
                      基础配置
                    </span>
                  ),
                  children: <ConfigPanel />,
                },
                {
                  key: 'llm',
                  label: (
                    <span>
                      <ThunderboltOutlined />
                      LLM配置
                    </span>
                  ),
                  children: <LLMPanel />,
                },
                {
                  key: 'admin',
                  label: (
                    <span>
                      <ControlOutlined />
                      高级管理
                    </span>
                  ),
                  children: <AdminPanel />,
                },
              ]}
            />
          </div>
        </Content>

        <Footer style={{ textAlign: 'center', background: colorBgContainer }}>
          敏感信息筛选工具 v3.0 © 2025 | Go + React | LLM智能分析 | 216+正则模式 | Excel支持 | WebSocket实时进度 | 本地化部署
        </Footer>
      </Layout>
    </ConfigProvider>
  );
}

export default App;
