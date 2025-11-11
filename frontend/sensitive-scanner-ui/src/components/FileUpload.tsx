import React, { useState, useEffect } from 'react';
import { Upload, Button, Card, Select, Space, message, Progress, List, Tag, Modal, Switch, Tooltip } from 'antd';
import { InboxOutlined, CloudUploadOutlined, DeleteOutlined, FileOutlined, ThunderboltOutlined, InfoCircleOutlined } from '@ant-design/icons';
import type { UploadProps, UploadFile } from 'antd';
import { scanFile, batchScanFiles, ScanResponse, BatchScanResponse, ScanWebSocket } from '../services/api';

const { Dragger } = Upload;

interface FileUploadProps {
  onScanComplete: (results: ScanResponse | BatchScanResponse) => void;
  onScanError: (error: string) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
}

interface FileProgress {
  filename: string;
  status: 'waiting' | 'processing' | 'completed' | 'error';
  progress: number;
  message?: string;
}

const FileUpload: React.FC<FileUploadProps> = ({
  onScanComplete,
  onScanError,
  loading,
  setLoading,
}) => {
  const [threshold, setThreshold] = useState(60);
  const [enableLLM, setEnableLLM] = useState(false);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [batchMode, setBatchMode] = useState(false);
  const [fileProgress, setFileProgress] = useState<Map<string, FileProgress>>(new Map());
  const [wsClient, setWsClient] = useState<ScanWebSocket | null>(null);
  const [clientId, setClientId] = useState<string | null>(null);
  const [progressModalVisible, setProgressModalVisible] = useState(false);

  // 初始化WebSocket
  useEffect(() => {
    const client = new ScanWebSocket();
    
    // 设置消息处理器
    client.on('scan_progress', (data: any) => {
      const { filename, progress } = data;
      setFileProgress(prev => {
        const newMap = new Map(prev);
        newMap.set(filename, {
          filename,
          status: 'processing',
          progress: progress.progress,
          message: progress.message,
        });
        return newMap;
      });
    });

    client.on('file_completed', (data: any) => {
      const { filename } = data;
      setFileProgress(prev => {
        const newMap = new Map(prev);
        newMap.set(filename, {
          filename,
          status: 'completed',
          progress: 100,
          message: '扫描完成',
        });
        return newMap;
      });
    });

    client.on('batch_progress', (data: any) => {
      const { current, total, filename, status } = data;
      console.log(`批量进度: ${current}/${total} - ${filename} - ${status}`);
    });

    setWsClient(client);

    return () => {
      client.disconnect();
    };
  }, []);

  // 连接WebSocket (用于批量上传时)
  const connectWebSocket = async () => {
    if (wsClient && !clientId) {
      try {
        const id = await wsClient.connect();
        setClientId(id);
        console.log('WebSocket连接成功, Client ID:', id);
      } catch (error) {
        console.error('WebSocket连接失败:', error);
      }
    }
  };

  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.warning('请先选择文件！');
      return;
    }

    setLoading(true);

    try {
      if (batchMode && fileList.length > 1) {
        // 批量模式
        await connectWebSocket();
        setProgressModalVisible(true);

        // 初始化进度
        const initialProgress = new Map<string, FileProgress>();
        fileList.forEach(file => {
          initialProgress.set(file.name, {
            filename: file.name,
            status: 'waiting',
            progress: 0,
          });
        });
        setFileProgress(initialProgress);

        const files = fileList.map(f => f.originFileObj as File);
        const results = await batchScanFiles(files, threshold, clientId || undefined, enableLLM);
        
        onScanComplete(results);
        message.success(`批量扫描完成: 成功 ${results.success_count} 个，失败 ${results.error_count} 个`);
      } else {
        // 单文件模式
        const file = fileList[0].originFileObj as File;
        const results = await scanFile(file, threshold, enableLLM);
        onScanComplete(results);
        message.success('扫描完成！');
      }
      
      setFileList([]);
      setFileProgress(new Map());
      setProgressModalVisible(false);
    } catch (error: any) {
      const errorMsg = error.response?.data?.error || error.message || '扫描失败';
      onScanError(errorMsg);
      message.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: batchMode,
    fileList,
    maxCount: batchMode ? 10 : 1,
    beforeUpload: (file) => {
      const allowedTypes = [
        'text/csv',
        'application/json',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
      ];

      const allowedExtensions = ['.csv', '.json', '.xlsx', '.xls'];
      const fileExtension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();

      const isValidType = allowedTypes.includes(file.type) || allowedExtensions.includes(fileExtension);
      
      if (!isValidType) {
        message.error(`文件 ${file.name} 格式不支持！只支持 CSV、JSON、Excel 格式`);
        return false;
      }

      const isLt100M = file.size / 1024 / 1024 < 100;
      if (!isLt100M) {
        message.error(`文件 ${file.name} 大小超过 100MB！`);
        return false;
      }

      return false; // 阻止自动上传
    },
    onChange: (info) => {
      setFileList(info.fileList);
    },
    onRemove: (file) => {
      setFileList(fileList.filter(f => f.uid !== file.uid));
    },
  };

  const getFileIcon = (filename: string) => {
    const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase();
    const colorMap: Record<string, string> = {
      '.csv': '#52c41a',
      '.json': '#1890ff',
      '.xlsx': '#fa8c16',
      '.xls': '#fa8c16',
    };
    return <FileOutlined style={{ color: colorMap[ext] || '#999' }} />;
  };

  const getFileSize = (size: number) => {
    return (size / 1024 / 1024).toFixed(2) + ' MB';
  };

  return (
    <>
      <Card 
        title="文件上传与配置" 
        bordered={false}
        style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
        extra={
          <Space>
            <span>批量模式:</span>
            <Select
              value={batchMode}
              onChange={setBatchMode}
              style={{ width: 100 }}
              options={[
                { value: false, label: '单文件' },
                { value: true, label: '批量' },
              ]}
            />
          </Space>
        }
      >
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Dragger {...uploadProps}>
            <p className="ant-upload-drag-icon">
              <InboxOutlined style={{ color: '#667eea' }} />
            </p>
            <p className="ant-upload-text">
              {batchMode ? '点击或拖拽多个文件到此区域上传' : '点击或拖拽文件到此区域上传'}
            </p>
            <p className="ant-upload-hint">
              支持 CSV、JSON、Excel (.xlsx/.xls) 格式，单个文件不超过 100MB
              {batchMode && <><br/>批量模式最多支持 10 个文件</>}
            </p>
          </Dragger>

          {/* 文件列表 */}
          {fileList.length > 0 && (
            <List
              size="small"
              bordered
              dataSource={fileList}
              renderItem={(file) => (
                <List.Item
                  actions={[
                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => setFileList(fileList.filter(f => f.uid !== file.uid))}
                    />
                  ]}
                >
                  <Space>
                    {getFileIcon(file.name)}
                    <span>{file.name}</span>
                    <Tag color="blue">{getFileSize(file.size || 0)}</Tag>
                  </Space>
                </List.Item>
              )}
            />
          )}

          <Space>
            <span>风险阈值：</span>
            <Select
              value={threshold}
              onChange={setThreshold}
              style={{ width: 150 }}
              options={[
                { value: 30, label: '低 (30分)' },
                { value: 60, label: '中 (60分)' },
                { value: 80, label: '高 (80分)' },
              ]}
            />
            <span style={{ color: '#999', fontSize: '12px' }}>
              只显示评分高于此阈值的字段
            </span>
          </Space>

          <Space>
            <ThunderboltOutlined style={{ color: '#667eea' }} />
            <span>启用LLM智能分析：</span>
            <Switch
              checked={enableLLM}
              onChange={setEnableLLM}
              checkedChildren="开启"
              unCheckedChildren="关闭"
            />
            <Tooltip title="启用后将使用大语言模型进行语义分析，提供更准确的敏感信息识别（需要先配置LLM）">
              <InfoCircleOutlined style={{ color: '#999' }} />
            </Tooltip>
            {enableLLM && (
              <Tag color="green">四维评分</Tag>
            )}
          </Space>

          <Button
            type="primary"
            icon={<CloudUploadOutlined />}
            size="large"
            loading={loading}
            disabled={fileList.length === 0}
            onClick={handleUpload}
            style={{ 
              width: '200px',
              background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
              border: 'none',
              height: '48px',
              fontSize: '16px'
            }}
          >
            {loading ? '扫描中...' : `开始扫描 (${fileList.length}个文件)`}
          </Button>
        </Space>
      </Card>

      {/* 批量进度模态框 */}
      <Modal
        title="批量扫描进度"
        open={progressModalVisible}
        footer={null}
        onCancel={() => setProgressModalVisible(false)}
        width={600}
      >
        <List
          dataSource={Array.from(fileProgress.values())}
          renderItem={(item) => (
            <List.Item>
              <Space direction="vertical" style={{ width: '100%' }}>
                <Space style={{ width: '100%', justifyContent: 'space-between' }}>
                  <span>{item.filename}</span>
                  <Tag color={
                    item.status === 'completed' ? 'success' :
                    item.status === 'processing' ? 'processing' :
                    item.status === 'error' ? 'error' : 'default'
                  }>
                    {item.status === 'waiting' && '等待中'}
                    {item.status === 'processing' && '扫描中'}
                    {item.status === 'completed' && '完成'}
                    {item.status === 'error' && '失败'}
                  </Tag>
                </Space>
                <Progress 
                  percent={Math.round(item.progress)} 
                  status={
                    item.status === 'completed' ? 'success' :
                    item.status === 'error' ? 'exception' : 'active'
                  }
                />
                {item.message && (
                  <span style={{ fontSize: '12px', color: '#999' }}>{item.message}</span>
                )}
              </Space>
            </List.Item>
          )}
        />
      </Modal>
    </>
  );
};

export default FileUpload;
