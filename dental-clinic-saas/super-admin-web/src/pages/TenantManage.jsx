import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  message,
  Popconfirm,
  Card,
  Badge
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  StopOutlined,
  CheckCircleOutlined,
  EyeOutlined
} from '@ant-design/icons';
import axios from 'axios';
import dayjs from 'dayjs';

const { Option } = Select;

const TenantManage = () => {
  const [loading, setLoading] = useState(false);
  const [dataSource, setDataSource] = useState([]);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [selectedTenant, setSelectedTenant] = useState(null);
  const [form] = Form.useForm();

  useEffect(() => {
    loadData();
  }, [currentPage, pageSize]);

  // 加载数据
  const loadData = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/api/admin/tenants', {
        params: {
          page: currentPage,
          pageSize
        }
      });

      if (response.data.success) {
        setDataSource(response.data.data.list);
        setTotal(response.data.data.pagination.total);
      }
    } catch (error) {
      message.error('加载数据失败');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // 打开新增/编辑弹窗
  const handleEdit = (record = null) => {
    setEditingRecord(record);
    if (record) {
      form.setFieldsValue(record);
    } else {
      form.resetFields();
    }
    setModalVisible(true);
  };

  // 保存
  const handleSave = async () => {
    try {
      const values = await form.validateFields();

      const url = editingRecord
        ? `/api/admin/tenants/${editingRecord.id}`
        : '/api/tenants/register';

      const method = editingRecord ? 'put' : 'post';

      const response = await axios[method](url, values);

      if (response.data.success) {
        message.success(editingRecord ? '更新成功' : '创建成功');
        setModalVisible(false);
        loadData();
      }
    } catch (error) {
      message.error('操作失败');
      console.error(error);
    }
  };

  // 暂停租户
  const handleSuspend = async (id) => {
    try {
      const response = await axios.post(`/api/admin/tenants/${id}/suspend`, {
        reason: '管理员手动暂停'
      });

      if (response.data.success) {
        message.success('已暂停租户');
        loadData();
      }
    } catch (error) {
      message.error('操作失败');
      console.error(error);
    }
  };

  // 激活租户
  const handleActivate = async (id) => {
    try {
      const response = await axios.post(`/api/admin/tenants/${id}/activate`);

      if (response.data.success) {
        message.success('已激活租户');
        loadData();
      }
    } catch (error) {
      message.error('操作失败');
      console.error(error);
    }
  };

  // 删除租户
  const handleDelete = async (id) => {
    try {
      const response = await axios.delete(`/api/admin/tenants/${id}`);

      if (response.data.success) {
        message.success('删除成功');
        loadData();
      }
    } catch (error) {
      message.error('删除失败');
      console.error(error);
    }
  };

  // 查看详情
  const handleViewDetail = async (record) => {
    try {
      const response = await axios.get(`/api/admin/tenants/${record.id}`);

      if (response.data.success) {
        setSelectedTenant(response.data.data);
        setDetailModalVisible(true);
      }
    } catch (error) {
      message.error('加载详情失败');
      console.error(error);
    }
  };

  // 状态标签渲染
  const renderStatus = (status) => {
    const statusMap = {
      active: { text: '正常', color: 'success' },
      suspended: { text: '已暂停', color: 'error' },
      expired: { text: '已过期', color: 'warning' },
      trial: { text: '试用中', color: 'processing' }
    };

    const item = statusMap[status] || statusMap.trial;
    return <Badge status={item.color} text={item.text} />;
  };

  // 表格列定义
  const columns = [
    {
      title: '租户ID',
      dataIndex: 'id',
      width: 200,
      ellipsis: true
    },
    {
      title: '诊所名称',
      dataIndex: 'tenant_name',
      width: 150
    },
    {
      title: '联系人',
      dataIndex: 'contact_name',
      width: 100
    },
    {
      title: '联系电话',
      dataIndex: 'contact_phone',
      width: 120
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: renderStatus
    },
    {
      title: '订阅到期日',
      dataIndex: 'subscription_end_date',
      width: 150,
      render: (date) => date ? dayjs(date).format('YYYY-MM-DD') : '-'
    },
    {
      title: '医生数',
      dataIndex: 'doctor_count',
      width: 80
    },
    {
      title: '患者数',
      dataIndex: 'patient_count',
      width: 80
    },
    {
      title: '创建时间',
      dataIndex: 'created_at',
      width: 150,
      render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right',
      width: 250,
      render: (_, record) => (
        <Space>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>

          {record.status === 'active' || record.status === 'trial' ? (
            <Popconfirm
              title="确认暂停该租户吗？"
              onConfirm={() => handleSuspend(record.id)}
            >
              <Button
                type="link"
                size="small"
                danger
                icon={<StopOutlined />}
              >
                暂停
              </Button>
            </Popconfirm>
          ) : (
            <Button
              type="link"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handleActivate(record.id)}
            >
              激活
            </Button>
          )}

          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>

          <Popconfirm
            title="确认删除该租户吗？此操作不可恢复！"
            onConfirm={() => handleDelete(record.id)}
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ];

  return (
    <div>
      <Card>
        <div style={{ marginBottom: 16 }}>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => handleEdit()}
          >
            新增租户
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={dataSource}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1500 }}
          pagination={{
            current: currentPage,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, size) => {
              setCurrentPage(page);
              setPageSize(size);
            }
          }}
        />
      </Card>

      {/* 新增/编辑弹窗 */}
      <Modal
        title={editingRecord ? '编辑租户' : '新增租户'}
        open={modalVisible}
        onOk={handleSave}
        onCancel={() => setModalVisible(false)}
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            label="诊所名称"
            name="tenant_name"
            rules={[{ required: true, message: '请输入诊所名称' }]}
          >
            <Input placeholder="请输入诊所名称" />
          </Form.Item>

          <Form.Item
            label="联系人姓名"
            name="contact_name"
            rules={[{ required: true, message: '请输入联系人姓名' }]}
          >
            <Input placeholder="请输入联系人姓名" />
          </Form.Item>

          <Form.Item
            label="联系电话"
            name="contact_phone"
            rules={[
              { required: true, message: '请输入联系电话' },
              { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
            ]}
          >
            <Input placeholder="请输入联系电话" />
          </Form.Item>

          <Form.Item
            label="联系邮箱"
            name="contact_email"
            rules={[{ type: 'email', message: '请输入正确的邮箱地址' }]}
          >
            <Input placeholder="请输入联系邮箱" />
          </Form.Item>

          <Form.Item label="地址" name="address">
            <Input.TextArea rows={3} placeholder="请输入诊所地址" />
          </Form.Item>

          {!editingRecord && (
            <Form.Item
              label="初始密码"
              name="password"
              rules={[{ required: true, message: '请输入初始密码' }]}
            >
              <Input.Password placeholder="请输入管理员初始密码" />
            </Form.Item>
          )}
        </Form>
      </Modal>

      {/* 详情弹窗 */}
      <Modal
        title="租户详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={800}
      >
        {selectedTenant && (
          <div>
            <h3>基本信息</h3>
            <p><strong>租户ID:</strong> {selectedTenant.id}</p>
            <p><strong>诊所名称:</strong> {selectedTenant.tenant_name}</p>
            <p><strong>联系人:</strong> {selectedTenant.contact_name}</p>
            <p><strong>联系电话:</strong> {selectedTenant.contact_phone}</p>
            <p><strong>状态:</strong> {renderStatus(selectedTenant.status)}</p>

            <h3>订阅信息</h3>
            {selectedTenant.currentSubscription ? (
              <>
                <p><strong>套餐:</strong> {selectedTenant.currentSubscription.plan_name}</p>
                <p><strong>类型:</strong> {selectedTenant.currentSubscription.plan_type}</p>
                <p><strong>到期时间:</strong> {dayjs(selectedTenant.subscription_end_date).format('YYYY-MM-DD')}</p>
              </>
            ) : (
              <p>暂无订阅</p>
            )}

            <h3>统计数据</h3>
            <p><strong>医生数量:</strong> {selectedTenant.doctor_count}</p>
            <p><strong>患者数量:</strong> {selectedTenant.patient_count}</p>
            <p><strong>预约数量:</strong> {selectedTenant.appointment_count}</p>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default TenantManage;
