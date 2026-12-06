import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { initData } from './data/storage/init';
import { GuestLayout } from './guest/GuestLayout';
import { AdminLayout } from './admin/layout/AdminLayout';
import { HomePage } from './guest/pages/HomePage';
import { MenuPage } from './guest/pages/MenuPage';
import { EventsPage } from './guest/pages/EventsPage';
import { HotelPage } from './guest/pages/HotelPage';
import { ProductSheet } from './guest/pages/ProductSheet';
import { CartPage } from './guest/pages/CartPage';
import { CheckoutPage } from './guest/pages/CheckoutPage';
import { ConfirmPage } from './guest/pages/ConfirmPage';
import { AdminLogin } from './admin/pages/AdminLogin';
import { AdminDashboard } from './admin/pages/AdminDashboard';
import { AdminRooms } from './admin/pages/AdminRooms';
import { AdminGuests } from './admin/pages/AdminGuests';
import { AdminMenu } from './admin/pages/AdminMenu';
import { AdminEvents } from './admin/pages/AdminEvents';
import { AdminOrders } from './admin/pages/AdminOrders';
import { AdminReports } from './admin/pages/AdminReports';
import { AdminSettings } from './admin/pages/AdminSettings';

export default function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    initData().finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);

  if (!ready) {
    return (
      <div className="grid min-h-screen place-items-center bg-paper">
        <div className="text-center space-y-2">
          <div className="text-3xl">🛎️</div>
          <p className="font-serif text-lg text-brand-deep animate-pulse">Hostería Atahualpa Yupanqui</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<GuestLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/r/:room" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/hotel" element={<HotelPage />} />
          <Route path="/product/:id" element={<ProductSheet />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/confirm/:orderId" element={<ConfirmPage />} />
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="rooms" element={<AdminRooms />} />
          <Route path="guests" element={<AdminGuests />} />
          <Route path="menu" element={<AdminMenu />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}