import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { DataTable, Column } from "@/components/DataTable";

interface ActivityLog {
  id: string;
  admin_id: string;
  action_type: string;
  entity_type: string;
  entity_id: string | null;
  entity_name: string | null;
  details: any;
  created_at: string;
  admin_first_name: string;
  admin_last_name: string;
  admin_email: string;
}

const actionTypeLabels: Record<string, string> = {
  create: 'Создание',
  edit: 'Редактирование',
  delete: 'Удаление',
  upload: 'Загрузка',
  download: 'Скачивание',
  view: 'Просмотр',
};

const entityTypeLabels: Record<string, string> = {
  student: 'Студенты',
  application: 'Заявки',
  university: 'Университеты',
  admin: 'Администраторы',
  file: 'Файлы',
  useful_file: 'Полезные файлы',
};

export default function ActivityHistory() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionFilter, setActionFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");

  useEffect(() => {
    fetchActivities();
  }, []);

  const fetchActivities = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('admin_activity_log_with_names')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }

      console.log('Fetched activities:', data);
      setActivities(data || []);
    } catch (error) {
      console.error('Error fetching activities:', error);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  // Колонки таблицы
  const columns: Column<ActivityLog>[] = [
    {
      key: "admin",
      label: "Пользователь",
      width: "1.5fr",
      sortable: true,
      sortFn: (a, b) => {
        const nameA = `${a.admin_last_name || ''} ${a.admin_first_name || ''}`;
        const nameB = `${b.admin_last_name || ''} ${b.admin_first_name || ''}`;
        return nameA.localeCompare(nameB);
      },
      render: (activity) => {
        const adminName = `${activity.admin_last_name || ''} ${activity.admin_first_name || ''}`.trim() || activity.admin_email || 'Неизвестный';
        return (
          <div>
            <p className="font-medium text-sm">{adminName}</p>
            {activity.admin_email && (
              <p className="text-xs text-muted-foreground">{activity.admin_email}</p>
            )}
          </div>
        );
      },
    },
    {
      key: "entity_type",
      label: "Функционал",
      width: "1fr",
      sortable: true,
      sortFn: (a, b) => a.entity_type.localeCompare(b.entity_type),
      render: (activity) => (
        <span className="text-sm">
          {entityTypeLabels[activity.entity_type] || activity.entity_type}
        </span>
      ),
    },
    {
      key: "action_type",
      label: "Действие",
      width: "1fr",
      sortable: true,
      sortFn: (a, b) => a.action_type.localeCompare(b.action_type),
      render: (activity) => (
        <span className="text-sm">
          {actionTypeLabels[activity.action_type] || activity.action_type}
        </span>
      ),
    },
    {
      key: "params",
      label: "Параметры",
      width: "2fr",
      render: (activity) => {
        try {
          const params: string[] = [];

          if (activity.entity_name) {
            params.push(activity.entity_name);
          }

          if (activity.details && typeof activity.details === 'object') {
            Object.entries(activity.details).forEach(([key, value]) => {
              if (value !== null && value !== undefined) {
                params.push(`${key}: ${value}`);
              }
            });
          }

          return (
            <div className="text-sm text-muted-foreground">
              {params.length > 0 ? params.join(' • ') : '—'}
            </div>
          );
        } catch (error) {
          console.error('Error rendering params:', error, activity);
          return <div className="text-sm text-muted-foreground">—</div>;
        }
      },
    },
    {
      key: "created_at",
      label: "Дата и время",
      width: "1fr",
      sortable: true,
      sortFn: (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      render: (activity) => {
        const date = new Date(activity.created_at);
        return (
          <div className="text-sm text-muted-foreground whitespace-nowrap">
            {date.toLocaleString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        );
      },
    },
  ];

  // Фильтрация
  const filteredActivities = activities.filter(activity => {
    const matchesAction = actionFilter === "all" || activity.action_type === actionFilter;
    const matchesEntity = entityFilter === "all" || activity.entity_type === entityFilter;
    return matchesAction && matchesEntity;
  });

  // Поиск
  const searchFn = (activity: ActivityLog, query: string) => {
    const searchLower = query.toLowerCase();
    return (
      activity.admin_first_name?.toLowerCase().includes(searchLower) ||
      activity.admin_last_name?.toLowerCase().includes(searchLower) ||
      activity.admin_email?.toLowerCase().includes(searchLower) ||
      activity.entity_name?.toLowerCase().includes(searchLower) ||
      false
    );
  };

  return (
    <AdminLayout currentPage="activity">
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">История действий</h1>
          <p className="text-muted-foreground">Полный журнал действий администраторов</p>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Action filter */}
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Тип действия" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все действия</SelectItem>
                  <SelectItem value="create">Создание</SelectItem>
                  <SelectItem value="edit">Редактирование</SelectItem>
                  <SelectItem value="delete">Удаление</SelectItem>
                  <SelectItem value="upload">Загрузка</SelectItem>
                  <SelectItem value="download">Скачивание</SelectItem>
                  <SelectItem value="view">Просмотр</SelectItem>
                </SelectContent>
              </Select>

              {/* Entity filter */}
              <Select value={entityFilter} onValueChange={setEntityFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Тип сущности" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все сущности</SelectItem>
                  <SelectItem value="student">Студенты</SelectItem>
                  <SelectItem value="application">Заявки</SelectItem>
                  <SelectItem value="university">Университеты</SelectItem>
                  <SelectItem value="admin">Администраторы</SelectItem>
                  <SelectItem value="file">Файлы</SelectItem>
                  <SelectItem value="useful_file">Полезные файлы</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Activity Log Table */}
        {loading ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground py-8">Загрузка...</p>
            </CardContent>
          </Card>
        ) : (
          <DataTable
            data={filteredActivities}
            columns={columns}
            searchPlaceholder="Поиск по пользователю или параметрам..."
            searchFn={searchFn}
            emptyMessage="Действий не найдено"
            getRowKey={(activity) => activity.id}
          />
        )}
      </div>
    </AdminLayout>
  );
}
