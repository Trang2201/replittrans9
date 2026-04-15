import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider } from "@/lib/theme-context";
import { LangProvider } from "@/lib/lang-context";
import { FloatingChat } from "@/components/shared/FloatingChat";
import NotFound from "@/pages/not-found";

import Home from "@/pages/home";
import BikesPage from "@/pages/bikes";
import BikeDetail from "@/pages/bike-detail";
import Login from "@/pages/auth/login";
import Register from "@/pages/auth/register";
import QuenMatKhau from "@/pages/auth/quen-mat-khau";
import DatLaiMatKhau from "@/pages/auth/dat-lai-mat-khau";
import Booking from "@/pages/booking";
import CustomerDashboard from "@/pages/dashboard/customer-dashboard";
import StaffDashboard from "@/pages/dashboard/staff-dashboard";
import AdminDashboard from "@/pages/dashboard/admin-dashboard";
import OrderDetail from "@/pages/order-detail";
import CreateOrder from "@/pages/admin/create-order";
import ContractDetail from "@/pages/admin/contract-detail";
import InvoiceDetail from "@/pages/admin/invoice-detail";
import VehicleDetail from "@/pages/admin/vehicle-detail";
import Contract from "@/pages/contract";
import HoTro from "@/pages/ho-tro";
import HuongDan from "@/pages/huong-dan";
import GioHang from "@/pages/gio-hang";
import TaiKhoan from "@/pages/tai-khoan";
import ThanhToan from "@/pages/thanh-toan";
import ThongBao from "@/pages/thong-bao";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const originalFetch = window.fetch;
window.fetch = async (input, init) => {
  const token = localStorage.getItem("token");
  const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
  if (token && (url.startsWith("/api") || url.startsWith(BASE + "/api"))) {
    init = init || {};
    // Use Headers constructor to properly copy existing headers (handles Headers objects and plain objects)
    const mergedHeaders = new Headers(init.headers as HeadersInit | undefined);
    mergedHeaders.set("Authorization", `Bearer ${token}`);
    init = { ...init, headers: mergedHeaders };
  }
  return originalFetch(input, init);
};

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/xe" component={BikesPage} />
      <Route path="/xe/:id" component={BikeDetail} />
      <Route path="/dang-nhap" component={Login} />
      <Route path="/dang-ky" component={Register} />
      <Route path="/quen-mat-khau" component={QuenMatKhau} />
      <Route path="/dat-lai-mat-khau" component={DatLaiMatKhau} />
      <Route path="/thanh-toan/:id" component={Booking} />
      <Route path="/dashboard" component={CustomerDashboard} />
      <Route path="/staff" component={StaffDashboard} />
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/don-thue/tao-moi" component={CreateOrder} />
      <Route path="/admin/contracts/:id" component={ContractDetail} />
      <Route path="/admin/invoices/:id" component={InvoiceDetail} />
      <Route path="/admin/orders/:id" component={AdminDashboard} />
      <Route path="/admin/vehicles/:id" component={VehicleDetail} />
      <Route path="/admin/:panel" component={AdminDashboard} />
      <Route path="/don-thue/:id" component={() => <OrderDetail />} />
      <Route path="/hop-dong/:id" component={Contract} />
      <Route path="/ho-tro" component={HoTro} />
      <Route path="/huong-dan" component={HuongDan} />
      <Route path="/gio-hang" component={GioHang} />
      <Route path="/thanh-toan" component={ThanhToan} />
      <Route path="/tai-khoan" component={TaiKhoan} />
      <Route path="/thong-bao" component={ThongBao} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <LangProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AuthProvider>
              <TooltipProvider>
                <Router />
                <Toaster />
                <FloatingChat />
              </TooltipProvider>
            </AuthProvider>
          </WouterRouter>
        </LangProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
