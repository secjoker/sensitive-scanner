import React from 'react';
import { Card, Row, Col } from 'antd';
import type { CardProps } from 'antd';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { ColumnResult } from '../services/api';

interface RiskChartsProps {
  results: ColumnResult[];
}

const RiskCharts: React.FC<RiskChartsProps> = ({ results }) => {
  // 风险等级分布
  const getRiskDistribution = () => {
    const distribution = { '极危': 0, '高危': 0, '中危': 0, '低危': 0 };
    results.forEach(r => {
      distribution[r.level as keyof typeof distribution]++;
    });

    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        bottom: '5%',
        left: 'center'
      },
      series: [
        {
          name: '风险等级',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            formatter: '{b}: {c}'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 16,
              fontWeight: 'bold'
            }
          },
          data: [
            { value: distribution['极危'], name: '极危', itemStyle: { color: '#f5222d' } },
            { value: distribution['高危'], name: '高危', itemStyle: { color: '#fa8c16' } },
            { value: distribution['中危'], name: '中危', itemStyle: { color: '#faad14' } },
            { value: distribution['低危'], name: '低危', itemStyle: { color: '#52c41a' } }
          ]
        }
      ]
    };
  };

  // Top 10 高风险字段
  const getTopRiskFields = () => {
    const top10 = results
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        max: 100,
        axisLabel: {
          formatter: '{value}'
        }
      },
      yAxis: {
        type: 'category',
        data: top10.map(r => r.column)
      },
      series: [
        {
          name: '风险分数',
          type: 'bar',
          data: top10.map(r => ({
            value: r.score,
            itemStyle: {
              color: r.score >= 80 ? '#f5222d' : r.score >= 60 ? '#fa8c16' : '#faad14'
            }
          })),
          label: {
            show: true,
            position: 'right',
            formatter: '{c}'
          }
        }
      ]
    };
  };

  // 评分维度对比
  const getScoreDimensions = () => {
    const avgContentScore = results.reduce((sum, r) => sum + r.content_score, 0) / results.length;
    const avgColumnScore = results.reduce((sum, r) => sum + r.column_score, 0) / results.length;
    const avgPatternScore = results.reduce((sum, r) => sum + r.pattern_score, 0) / results.length;

    return {
      tooltip: {
        trigger: 'axis'
      },
      radar: {
        indicator: [
          { name: '内容特征', max: 50 },
          { name: '列名上下文', max: 30 },
          { name: '数据模式', max: 20 }
        ],
        splitArea: {
          areaStyle: {
            color: ['rgba(114, 46, 209, 0.1)', 'rgba(114, 46, 209, 0.2)',
                    'rgba(114, 46, 209, 0.3)', 'rgba(114, 46, 209, 0.4)',
                    'rgba(114, 46, 209, 0.5)']
          }
        }
      },
      series: [
        {
          name: '平均评分',
          type: 'radar',
          data: [
            {
              value: [avgContentScore, avgColumnScore, avgPatternScore],
              name: '平均维度评分',
              itemStyle: {
                color: '#667eea'
              },
              areaStyle: {
                color: 'rgba(102, 126, 234, 0.3)'
              }
            }
          ]
        }
      ]
    };
  };

  return (
    <Card 
      title="数据可视化分析" 
      bordered={false}
      style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
    >
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card title="风险等级分布" bordered={false}>
            <ReactECharts option={getRiskDistribution()} style={{ height: '350px' }} />
          </Card>
        </Col>
        
        <Col xs={24} md={12}>
          <Card title="评分维度对比" bordered={false}>
            <ReactECharts option={getScoreDimensions()} style={{ height: '350px' }} />
          </Card>
        </Col>
        
        <Col xs={24}>
          <Card title="Top 10 高风险字段" bordered={false}>
            <ReactECharts option={getTopRiskFields()} style={{ height: '400px' }} />
          </Card>
        </Col>
      </Row>
    </Card>
  );
};

export default RiskCharts;
