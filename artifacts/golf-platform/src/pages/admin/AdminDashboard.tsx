import React, { useState } from "react";
import { useGetAnalytics, useAdminGetUsers, useGetDraws, useCreateDraw, useGetCharities } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, Button, Input, Label, Badge, Modal } from "@/components/ui";
import { formatCurrency } from "@/lib/utils";
import { PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { Users, PoundSterling, Trophy, Heart } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";

const drawSchema = z.object({
  name: z.string().min(2, "Name required"),
  drawDate: z.string().min(1, "Date required"),
  drawType: z.enum(["random", "algorithmic"])
});
type DrawForm = z.infer<typeof drawSchema>;

export default function AdminDashboard() {
  const { data: analytics, isLoading: analyticsLoading } = useGetAnalytics();
  const { data: usersData } = useAdminGetUsers({ page: 1, limit: 10 });
  const { data: draws } = useGetDraws();
  const { data: charities } = useGetCharities();
  
  const queryClient = useQueryClient();
  const createDrawMutation = useCreateDraw({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ["/api/draws"] });
        setIsDrawModalOpen(false);
      }
    }
  });

  const [isDrawModalOpen, setIsDrawModalOpen] = useState(false);
  const { register, handleSubmit } = useForm<DrawForm>({
    resolver: zodResolver(drawSchema),
    defaultValues: { drawType: 'algorithmic' }
  });

  const onDrawSubmit = (data: DrawForm) => {
    // API expects full ISO string, pad time if using just date input
    const fullDate = new Date(data.drawDate).toISOString();
    createDrawMutation.mutate({
      data: {
        name: data.name,
        drawDate: fullDate,
        drawType: data.drawType
      }
    });
  };

  const COLORS = ['#10B981', '#FBBF24', '#F43F5E', '#3B82F6', '#8B5CF6'];

  if (analyticsLoading) return <div className="p-10 text-center animate-pulse">Loading Admin Data...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-display font-bold">Admin Control Panel</h1>
        <p className="text-muted-foreground">Platform overview and management.</p>
      </div>

      {/* Top Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-blue-500/20 text-blue-500 rounded-lg"><Users size={20}/></div>
            <div>
              <p className="text-sm text-muted-foreground">Active Subs</p>
              <h3 className="text-2xl font-bold">{analytics?.activeSubscribers}</h3>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-primary/20 text-primary rounded-lg"><PoundSterling size={20}/></div>
            <div>
              <p className="text-sm text-muted-foreground">Monthly Rev</p>
              <h3 className="text-2xl font-bold">{formatCurrency(analytics?.monthlyRevenue || 0)}</h3>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-accent/20 text-accent rounded-lg"><Trophy size={20}/></div>
            <div>
              <p className="text-sm text-muted-foreground">Total Prize Pool</p>
              <h3 className="text-2xl font-bold">{formatCurrency(analytics?.totalPrizePool || 0)}</h3>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 flex items-center gap-4">
            <div className="p-3 bg-pink-500/20 text-pink-500 rounded-lg"><Heart size={20}/></div>
            <div>
              <p className="text-sm text-muted-foreground">Charity Raised</p>
              <h3 className="text-2xl font-bold">{formatCurrency(analytics?.totalCharityContributions || 0)}</h3>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Main Content Area */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Draws Management */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Draws Management</CardTitle>
              <Button size="sm" variant="primary" onClick={() => setIsDrawModalOpen(true)}>Create Draw</Button>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {draws?.map(draw => (
                  <div key={draw.id} className="flex items-center justify-between p-4 bg-secondary/30 rounded-xl border border-border">
                    <div>
                      <h4 className="font-bold">{draw.name}</h4>
                      <p className="text-xs text-muted-foreground">Pool: {formatCurrency(draw.totalPool)}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <Badge variant={draw.status === 'completed' ? 'default' : 'warning'}>{draw.status}</Badge>
                      {draw.status !== 'completed' && (
                         <Button size="sm" variant="outline" className="h-8 text-xs">Simulate / Execute</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Users */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Users</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs text-muted-foreground bg-secondary/50">
                    <tr>
                      <th className="px-4 py-3 rounded-tl-lg">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3 rounded-tr-lg">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersData?.users.map(u => (
                      <tr key={u.id} className="border-b border-border/50 hover:bg-secondary/20">
                        <td className="px-4 py-3 font-medium">{u.firstName} {u.lastName}</td>
                        <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                        <td className="px-4 py-3">
                          <Badge variant={u.isActive ? 'success' : 'default'}>{u.isActive ? 'Active' : 'Inactive'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Charity Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics?.charityBreakdown}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="totalContributions"
                      nameKey="charityName"
                    >
                      {analytics?.charityBreakdown.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ backgroundColor: '#12141D', borderColor: '#2E354A', borderRadius: '8px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-4">
                {analytics?.charityBreakdown.map((c, i) => (
                  <div key={c.charityId} className="flex justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }}/>
                      <span className="truncate w-32">{c.charityName}</span>
                    </span>
                    <span className="font-bold">{formatCurrency(c.totalContributions)}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal isOpen={isDrawModalOpen} onClose={() => setIsDrawModalOpen(false)} title="Create New Draw">
        <form onSubmit={handleSubmit(onDrawSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Draw Name</Label>
            <Input {...register("name")} placeholder="e.g. October Major Draw" />
          </div>
          <div className="space-y-2">
            <Label>Draw Date & Time</Label>
            <Input type="datetime-local" {...register("drawDate")} />
          </div>
          <div className="space-y-2">
            <Label>Draw Type</Label>
            <select {...register("drawType")} className="flex h-12 w-full rounded-xl border-2 border-border bg-background/50 px-4 py-2">
              <option value="algorithmic">Algorithmic (Balances payouts)</option>
              <option value="random">Pure Random</option>
            </select>
          </div>
          <Button type="submit" variant="primary" className="w-full mt-4" isLoading={createDrawMutation.isPending}>
            Create Draw
          </Button>
        </form>
      </Modal>

    </div>
  );
}
