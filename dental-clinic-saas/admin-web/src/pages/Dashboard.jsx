import React, { useEffect, useState } from 'react';
import { Card, Row, Col, Statistic, Table, Tag, Progress } from 'antd';
import {
  UserOutlined,
  CalendarOutlined,
  DollarOutlined,
  TeamOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import axios from 'axios';

const Dashboard = () => {
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    doctor_count: 0,
    patient_count: 0,
    appointment_count: 0,
    today_appointment_count: 0,
    total_revenue: 0
  });

  const [todayAppointments, setTodayAppointments] = useState([]);

  useEffect(() => {
    loadStats();
    loadTodayAppointments();
  }, []);

  // 加载统计数据
  const loadStats = async () => {
    try {
      const response = await axios.get('/api/tenants/stats');
      if (response.data.success) {
        setStats(response.data.data);
      }
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  };

  // 加载今日预约
  const loadTodayAppointments = async () => {
    try {
      const response = await axios.get('/api/appointments', {
        params: {
          date: new Date().toISOString().split('T')[0],
          pageSize: 10
        }
      });
      if (response.data.success) {
        setTodayAppointments(response.data.data.list);
      }
    } catch (error) {
      console.error('加载今日预约失败:', error);
    }
  };

  // 预约趋势图表配置
  const appointmentTrendOption = {
    title: {
      text: '预约趋势（近7天）'
    },
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
      data: ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '预约数',
        type: 'line',
        data: [12, 18, 15, 22, 25, 30, 28],
        smooth: true,
        itemStyle: { color: '#1890ff' }
      }
    ]
  };

  // 收入统计图表配置
  const revenueOption = {
    title: {
      text: '收入统计（近12个月）'
    },
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
      data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
    },
    yAxis: {
      type: 'value'
    },
    series: [
      {
        name: '收入',
        type: 'bar',
        data: [8000, 9500, 11000, 12000, 13500, 15000, 16000, 14500, 13000, 15500, 17000, 18000],
        itemStyle: { color: '#52c41a' }
      }
    ]
  };

  // 今日预约列表列定义
  const columns = [
    {
      title: '排队号',
      dataIndex: 'queue_number',
      width: 80
    },
    {
      title: '患者姓名',
      dataIndex: 'patient_name'
    },
    {
      title: '医生',
      dataIndex: 'doctor_name'
    },
    {
      title: '预约时间',
      dataIndex: 'appointment_time'
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status) => {
        const statusMap = {
          pending: { text: '待确认', color: 'default' },
          confirmed: { text: '已确认', color: 'blue' },
          in_progress: { text: '就诊中', color: 'processing' },
          completed: { text: '已完成', color: 'success' },
          cancelled: { text: '已取消', color: 'error' }
        };
        const item = statusMap[status] || statusMap.pending;
        return <Tag color={item.color}>{item.text}</Tag>;
      }
    }
  ];

  return (
    <div>
      <h2>数据概览</h2>

      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="医生总数"
              value={stats.doctor_count}
              prefix={<UserOutlined />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="患者总数"
              value={stats.patient_count}
              prefix={<TeamOutlined />}
              suffix="人"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日预约"
              value={stats.today_appointment_count}
              prefix={<CalendarOutlined />}
              suffix="个"
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总收入"
              value={stats.total_revenue}
              precision={2}
              prefix={<DollarOutlined />}
              suffix="元"
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {/* 图表 */}
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card>
            <ReactECharts option={appointmentTrendOption} style={{ height: 300 }} />
          </Card>
        </Col>
        <Col span={12}>
          <Card>
            <ReactECharts option={revenueOption} style={{ height: 300 }} />
          </Card>
        </Col>
      </Row>

      {/* 今日预约列表 */}
      <Card title="今日预约" extra={<a href="/appointments">查看全部</a>}>
        <Table
          columns={columns}
          dataSource={todayAppointments}
          rowKey="id"
          pagination={false}
          loading={loading}
        />
      </Card>
    </div>
  );
};

export default Dashboard;
