"use client"

import { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker, Select, Tooltip as AntdTooltip } from "antd"
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import ProtectedRoute from "@/components/auth/ProtectedRoute"
import { cn } from "@/lib/utils"
import { useSetDashboardHeader } from "@/components/admin/dashboardHeaderContext"
import { showToast } from "@/lib/toast"
import { usePermission } from "@/hooks/usePermission"
import { useAppDispatch } from "@/lib/redux/store"
import { baseApi } from "@/lib/redux/api/baseApi"
import PermissionDenied from "@/components/auth/PermissionDenied"
import { useGetUsersQuery } from "@/lib/redux/features/users/usersApi"
import {
  useGetDashboardAnalyticsQuery,
  useGetMeasurementsQuery,
  useAssignEmployeeMutation,
  useGetEligibleEmployeesQuery
} from "@/lib/redux/features/measurements/measurementsApi"

interface MeasurementRow {
  key: string
  id: string
  date: string
  type: "New" | "Repair"
  customerName: string
  contactNo: string
  distributorName: string
  channel: "Direct" | "Indirect"
  status: "Pending" | "In Progress" | "Completed"
  assignedTo: string
}



export default function DashboardPage() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/website-admin');
  }, [router]);
  const { hasPermission, userType, permissions, user } = usePermission()
  const isAdmin = userType === 'ADMIN' || user?.userType === 'ADMIN'

  const { data: usersRes } = useGetUsersQuery({ page: 1, limit: 100, status: 'ACTIVE' })

  const technicians = useMemo(() => {
    const list = usersRes?.data?.users || []
    const techs = list
      .filter((u: any) => u.role?.toLowerCase() === 'technician')
      .map((u: any) => ({
        value: u.name,
        label: u.name
      }))
    if (techs.length === 0) {
      return [
        { value: "Sanjeev kumar", label: "Sanjeev kumar" },
        { value: "Amit", label: "Amit" }
      ]
    }
    return techs
  }, [usersRes])

  useEffect(() => {
    if (userType && userType !== 'ADMIN' && !hasPermission('dashboard.view')) {
      const getRedirectPath = (type: string, perms: string[]) => {
        const routes = [
          { perm: 'users.view', path: '/dashboard/team' },
          { perm: 'roles.view', path: '/dashboard/roles' },
          { perm: 'distributors.view', path: '/dashboard/distributors' },
          { perm: 'measurements.view', path: '/dashboard/measurements' },
          { perm: 'products.view', path: '/dashboard/products' },
          { perm: 'reports.view', path: '/dashboard/reports' },
          { perm: 'fields.view', path: '/dashboard/fields' },
        ];
        const hasPerm = (requiredPermission: string): boolean => {
          if (perms.includes(requiredPermission)) return true;
          const parts = requiredPermission.split('.');
          if (parts.length > 0) {
            const moduleName = parts[0];
            if (perms.includes(`${moduleName}.full_access`)) return true;
          }
          return false;
        };

        for (const route of routes) {
          if (hasPerm(route.perm)) {
            return route.path;
          }
        }
        return null;
      };
      const redirectPath = getRedirectPath(userType, permissions);
      if (redirectPath) {
        router.push(redirectPath);
      }
    }
  }, [hasPermission, userType, permissions, router])



  const [dateRange, setDateRange] = useState<any>(null)
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear().toString())
  const [chartMode, setChartMode] = useState<"year" | "month">("year")
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return monthNames[new Date().getMonth()];
  })

  const fromDate = dateRange?.[0]?.format?.("YYYY-MM-DD")
  const toDate = dateRange?.[1]?.format?.("YYYY-MM-DD")

  const { data: analyticsRes, refetch: refetchAnalytics, isFetching: isAnalyticsFetching } = useGetDashboardAnalyticsQuery({
    year: fromDate ? undefined : selectedYear,
    month: fromDate ? undefined : (chartMode === "month" ? selectedMonth : undefined),
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
  });

  const { data: recentMeasurementsRes, refetch: refetchMeasurements, isFetching: isRecentFetching } = useGetMeasurementsQuery({
    page: 1,
    limit: 5,
  });

  const [activeCellId, setActiveCellId] = useState<string | null>(null)
  const { data: cellEmployeesRes } = useGetEligibleEmployeesQuery(activeCellId || "", {
    skip: !activeCellId,
  })


  const [assignEmployee] = useAssignEmployeeMutation();

  const kpis = useMemo(() => {
    return analyticsRes?.data?.kpis || {
      totalMeasurements: 0,
      activeDistributors: 0,
      pendingOrders: 0,
      qcPass: 0,
    };
  }, [analyticsRes]);

  const resolvedChartData = useMemo(() => {
    return analyticsRes?.data?.volumeChart || [];
  }, [analyticsRes]);

  const salesChannelsData = useMemo(() => {
    return analyticsRes?.data?.salesChannels || [];
  }, [analyticsRes]);

  const totalChannelsCount = useMemo(() => {
    return salesChannelsData.reduce((acc, curr) => acc + curr.value, 0);
  }, [salesChannelsData]);

  const pieData = useMemo(() => {
    if (totalChannelsCount === 0) {
      return [
        { name: "Direct", value: 0, color: "#f59e0b" },
        { name: "Indirect", value: 0, color: "#10b981" }
      ];
    }
    return salesChannelsData.map(c => ({
      name: c.name,
      value: Math.round((c.value / totalChannelsCount) * 100),
      color: c.color
    }));
  }, [salesChannelsData, totalChannelsCount]);

  const recentMeasurements = useMemo(() => {
    const list = recentMeasurementsRes?.data?.measurements || [];
    return list.map((m: any) => ({
      key: m.id,
      id: m.orderNumber || m.id,
      realId: m.id,
      date: m.date || '-',
      type: m.type || 'New',
      customerName: m.customerName || '-',
      contactNo: m.contactNo || '-',
      distributorName: m.distributorName || '-',
      channel: m.channel || 'Direct',
      status: m.status === 'PENDING' ? 'Pending' : m.status === 'IN_PROGRESS' ? 'In Progress' : m.status === 'COMPLETED' ? 'Completed' : m.status,
      statusRaw: m.status,
      assignedTo: m.assignedTo || '',
      assignedToId: m.assignedToId || '',
      isLevelInProgress: m.isLevelInProgress || false,
    }));
  }, [recentMeasurementsRes]);

  const yAxisProps = useMemo(() => {
    return {
      domain: [0, 'auto'] as any,
      ticks: undefined,
    };
  }, []);

  const dispatch = useAppDispatch();
  const syncing = isAnalyticsFetching || isRecentFetching;

  const handleSync = () => {
    dispatch(baseApi.util.invalidateTags(['Order', 'User']));
    showToast.success("Dashboard refreshed");
  }

  const headerExtraPicker = useMemo(() => (
    <DatePicker.RangePicker
      value={dateRange}
      onChange={(dates) => setDateRange(dates)}
      className="h-10 border-gray-200 rounded-xl text-sm"
      format="YYYY-MM-DD"
      placeholder={["Start Date", "End Date"]}
    />
  ), [dateRange])

  useSetDashboardHeader({
    title: "Dashboard",
    onSync: handleSync,
    syncing,
    headerExtra: headerExtraPicker
  })

  const handleAssignChange = async (id: string, employeeId: string | null) => {
    try {
      await assignEmployee({ id, employeeId }).unwrap();
      showToast.success("Employee assigned successfully");
      setActiveCellId(null);
    } catch (err: any) {
      showToast.error(err?.data?.error?.message || "Failed to assign employee");
    }
  }

  if (userType !== 'ADMIN' && !hasPermission('dashboard.view')) {
    const hasAnyOtherPermission = [
      'users.view', 'roles.view', 'distributors.view',
      'measurements.view', 'products.view', 'reports.view', 'fields.view'
    ].some(perm => hasPermission(perm));

    if (!hasAnyOtherPermission) {
      return <PermissionDenied />;
    }
  }

  return (
    <ProtectedRoute>
      <div className="p-6 space-y-6 bg-gray-50 min-h-screen text-gray-800">

        {/* Statistics Cards */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="shadow-sm border border-gray-100 bg-white">
            <CardContent className="p-5">
              <div className="text-sm font-medium text-gray-500">Total Measurements</div>
              <div className="text-3xl font-bold text-indigo-600 mt-2">
                {kpis.totalMeasurements.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border border-gray-100 bg-white">
            <CardContent className="p-5">
              <div className="text-sm font-medium text-gray-500">Active Distributors</div>
              <div className="text-3xl font-bold text-gray-900 mt-2">
                {kpis.activeDistributors.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border border-gray-100 bg-white">
            <CardContent className="p-5">
              <div className="text-sm font-medium text-gray-500">Pending Orders</div>
              <div className="text-3xl font-bold text-indigo-600 mt-2">
                {kpis.pendingOrders.toLocaleString()}
              </div>
            </CardContent>
          </Card>
          <Card className="shadow-sm border border-gray-100 bg-white">
            <CardContent className="p-5">
              <div className="text-sm font-medium text-gray-500">QC Pass</div>
              <div className="text-3xl font-bold text-gray-900 mt-2">
                {kpis.qcPass.toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Measurement Volume Line Chart */}
          <Card className="lg:col-span-2 shadow-sm border border-gray-100 bg-white">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div className="flex items-center gap-4">
                <CardTitle className="text-base font-semibold text-gray-900">Measurement Volume</CardTitle>
                {fromDate && toDate ? (
                  <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full uppercase tracking-wider">
                    Custom Date Range Active
                  </span>
                ) : (
                  <div className="flex bg-gray-100 p-0.5 rounded-lg border border-gray-200">
                    <button
                      onClick={() => setChartMode("year")}
                      className={cn(
                        "px-3 py-1 text-xs font-semibold rounded-md transition-all",
                        chartMode === "year" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
                      )}
                    >
                      Year
                    </button>
                    <button
                      onClick={() => setChartMode("month")}
                      className={cn(
                        "px-3 py-1 text-xs font-semibold rounded-md transition-all",
                        chartMode === "month" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
                      )}
                    >
                      Month
                    </button>
                  </div>
                )}
              </div>
              {fromDate && toDate ? (
                <span className="text-xs text-gray-500 font-bold bg-slate-50 border border-slate-100 rounded-xl px-3 py-1.5 shadow-sm">
                  {fromDate} to {toDate}
                </span>
              ) : chartMode === "year" ? (
                <Select
                  value={selectedYear}
                  onChange={(val) => setSelectedYear(val)}
                  options={[{ value: "2026", label: "2026" }, { value: "2025", label: "2025" }]}
                  className="w-24 border-gray-200"
                />
              ) : (
                <Select
                  value={selectedMonth}
                  onChange={(val) => setSelectedMonth(val)}
                  options={[
                    { value: "Jan", label: "Jan" },
                    { value: "Feb", label: "Feb" },
                    { value: "Mar", label: "Mar" },
                    { value: "Apr", label: "Apr" },
                    { value: "May", label: "May" },
                    { value: "Jun", label: "Jun" },
                    { value: "Jul", label: "Jul" },
                    { value: "Aug", label: "Aug" },
                    { value: "Sep", label: "Sep" },
                    { value: "Oct", label: "Oct" },
                    { value: "Nov", label: "Nov" },
                    { value: "Dec", label: "Dec" },
                  ]}
                  className="w-24 border-gray-200"
                />
              )}
            </CardHeader>
            <CardContent>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={resolvedChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="volumeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                    <XAxis dataKey="label" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis
                      stroke="#9ca3af"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      domain={yAxisProps.domain}
                      ticks={yAxisProps.ticks}
                    />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="volume"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#volumeGrad)"
                      activeDot={{ r: 6 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Sales Channels Pie Chart */}
          <Card className="shadow-sm border border-gray-100 bg-white flex flex-col">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold text-gray-900">Sales Channels</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center items-center">
              <div className="h-48 w-full relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legends */}
              <div className="flex gap-8 justify-center mt-4 w-full">
                {pieData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2 text-sm text-gray-600">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="capitalize">{item.name}</span>
                    <span className="font-semibold text-gray-900 ml-1">{item.value}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Measurements Table */}
        <Card className="shadow-sm border border-gray-100 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base font-semibold text-gray-900">Recent Measurements</CardTitle>
            <button
              onClick={() => router.push("/dashboard/measurements")}
              className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center"
            >
              View all &gt;
            </button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto rounded-2xl">
            <table className="w-full text-left border-collapse min-w-[1100px]">
              <thead>
                <tr className="bg-[#4a5568] text-white uppercase text-xs font-semibold tracking-wider border-b border-gray-200">
                  <th className="py-4 px-6">ID</th>
                  <th className="py-4 px-6">Date</th>
                  <th className="py-4 px-6">Type</th>
                  <th className="py-4 px-6">Customer name</th>
                  <th className="py-4 px-6">Contact no.</th>
                  <th className="py-4 px-6">Distributor name</th>
                  <th className="py-4 px-6">Channel</th>
                  <th className="py-4 px-6 text-center">Status</th>
                  <th className="py-4 px-6 text-center">Assigned to</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm text-gray-700 bg-white font-medium">
                {recentMeasurements.map((row: any) => (
                  <tr key={row.key} className="hover:bg-gray-50/50 transition-colors">
                    <td
                      onClick={() => router.push(`/dashboard/measurements?highlight=${row.realId}`)}
                      className="py-4 px-6 font-bold text-indigo-600 whitespace-nowrap hover:underline cursor-pointer"
                    >
                      {row.id}
                    </td>
                    <td className="py-4 px-6 text-gray-500 whitespace-nowrap">{row.date}</td>
                    <td className="py-4 px-6">
                      <span className={cn(
                        "px-2.5 py-0.5 rounded text-xs font-semibold whitespace-nowrap",
                        row.type === "New" ? "bg-purple-50 text-purple-600" : "bg-orange-50 text-orange-600"
                      )}>
                        {row.type}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-900 capitalize whitespace-nowrap">{row.customerName}</td>
                    <td className="py-4 px-6 whitespace-nowrap">{row.contactNo}</td>
                    <td className="py-4 px-6 whitespace-nowrap">{row.distributorName}</td>
                    <td className="py-4 px-6 whitespace-nowrap">{row.channel}</td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={cn(
                        "px-2.5 py-0.5 rounded text-xs font-semibold",
                        row.statusRaw === "PENDING" && "bg-red-50 text-red-600",
                        row.statusRaw === "IN_PROGRESS" && "bg-blue-50 text-blue-600",
                        row.statusRaw === "COMPLETED" && "bg-green-50 text-green-600"
                      )}>
                        {row.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-center items-center">
                        {row.statusRaw === "COMPLETED" ? (
                          <span className="text-gray-400 text-xs italic">Completed</span>
                        ) : row.isLevelInProgress ? (
                          <AntdTooltip title="Assignment locked - work is currently in progress.">
                            <div className="inline-block cursor-not-allowed">
                              <Select
                                labelInValue
                                value={row.assignedToId ? { value: row.assignedToId, label: row.assignedTo || "Assign" } : undefined}
                                placeholder="Assign"
                                className="w-36 text-xs font-semibold pointer-events-none"
                                disabled
                              />
                            </div>
                          </AntdTooltip>
                        ) : (
                          <Select
                            labelInValue
                            value={row.assignedToId ? { value: row.assignedToId, label: row.assignedTo || "Assign" } : undefined}
                            placeholder="Assign"
                            onOpenChange={(open) => open && setActiveCellId(row.realId)}
                            onChange={(val) => handleAssignChange(row.realId, val.value)}
                            options={activeCellId === row.realId ? (cellEmployeesRes?.data || []) : []}
                            loading={activeCellId === row.realId && !cellEmployeesRes}
                            className="w-36 text-xs font-semibold"
                            disabled={!hasPermission("measurements.assign") && !hasPermission("measurements.assign_task") && !hasPermission("measurements.full_access") && !isAdmin}
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

      </div>
    </ProtectedRoute>
  )
}
