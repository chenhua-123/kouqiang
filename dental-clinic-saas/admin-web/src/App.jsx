import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import 'dayjs/locale/zh-cn';

// 页面组件
import Login from './pages/Login';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import DoctorList from './pages/Doctor/DoctorList';
import DoctorSchedule from './pages/Doctor/DoctorSchedule';
import AppointmentList from './pages/Appointment/AppointmentList';
import PatientList from './pages/Patient/PatientList';
import ServiceList from './pages/Service/ServiceList';
import PaymentList from './pages/Payment/PaymentList';
import SubscriptionManage from './pages/Subscription/SubscriptionManage';
import SettingIndex from './pages/Setting/SettingIndex';

// 路由守卫
const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" replace />;
};

function App() {
  return (
    <ConfigProvider locale={zhCN}>
      <BrowserRouter>
        <Routes>
          {/* 登录页 */}
          <Route path="/login" element={<Login />} />

          {/* 主应用 */}
          <Route
            path="/*"
            element={
              <PrivateRoute>
                <Layout />
              </PrivateRoute>
            }
          >
            {/* 首页 */}
            <Route path="" element={<Dashboard />} />

            {/* 医生管理 */}
            <Route path="doctors" element={<DoctorList />} />
            <Route path="doctors/schedule" element={<DoctorSchedule />} />

            {/* 预约管理 */}
            <Route path="appointments" element={<AppointmentList />} />

            {/* 患者管理 */}
            <Route path="patients" element={<PatientList />} />

            {/* 服务项目 */}
            <Route path="services" element={<ServiceList />} />

            {/* 财务管理 */}
            <Route path="payments" element={<PaymentList />} />

            {/* 订阅管理 */}
            <Route path="subscription" element={<SubscriptionManage />} />

            {/* 系统设置 */}
            <Route path="settings" element={<SettingIndex />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

export default App;
