import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Bell, 
  CheckCircle, 
  Clock, 
  AlertCircle, 
  FileText,
  University,
  Shield,
  Home
} from "lucide-react";

const notifications = [
  {
    id: 1,
    type: 'success',
    title: 'Документы приняты',
    message: 'Ваши документы для поступления в Пекинский университет успешно приняты и переданы на рассмотрение.',
    time: '2 часа назад',
    category: 'applications',
    read: false
  },
  {
    id: 2,
    type: 'warning',
    title: 'Требуется дополнительный документ',
    message: 'Для университета Цинхуа необходимо предоставить справку о владении английским языком.',
    time: '5 часов назад',
    category: 'documents',
    read: false
  },
  {
    id: 3,
    type: 'info',
    title: 'Обновление статуса визы',
    message: 'Ваша заявка на получение студенческой визы X1 находится на рассмотрении в консульстве.',
    time: '1 день назад',
    category: 'visa',
    read: true
  },
  {
    id: 4,
    type: 'info',
    title: 'Бронирование общежития',
    message: 'Доступны места в общежитии Шанхайского университета. Рекомендуем забронировать как можно скорее.',
    time: '2 дня назад',
    category: 'dormitory',
    read: true
  },
  {
    id: 5,
    type: 'success',
    title: 'Платеж получен',
    message: 'Платеж за консультационные услуги успешно обработан. Спасибо за доверие!',
    time: '3 дня назад',
    category: 'payment',
    read: true
  }
];

const getNotificationIcon = (type: string, category: string) => {
  if (type === 'success') return <CheckCircle className="h-5 w-5 text-green-500" />;
  if (type === 'warning') return <AlertCircle className="h-5 w-5 text-amber-500" />;
  
  switch (category) {
    case 'applications': return <University className="h-5 w-5 text-blue-500" />;
    case 'documents': return <FileText className="h-5 w-5 text-purple-500" />;
    case 'visa': return <Shield className="h-5 w-5 text-indigo-500" />;
    case 'dormitory': return <Home className="h-5 w-5 text-orange-500" />;
    default: return <Bell className="h-5 w-5 text-muted-foreground" />;
  }
};

const getCategoryName = (category: string) => {
  const categories: { [key: string]: string } = {
    applications: 'Заявки',
    documents: 'Документы',
    visa: 'Виза',
    dormitory: 'Общежитие',
    payment: 'Платежи'
  };
  return categories[category] || 'Общее';
};

export default function Notifications() {
  const unreadCount = notifications.filter(n => !n.read).length;
  
  return (
    <Layout currentPage="notifications">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Уведомления</h1>
            <p className="text-muted-foreground mt-1">
              Следите за важными обновлениями по вашим заявкам
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <Badge variant="secondary" className="px-3 py-1">
              Непрочитанных: {unreadCount}
            </Badge>
            <Button variant="outline" size="sm">
              Отметить все как прочитанные
            </Button>
          </div>
        </div>

        {/* Notifications List */}
        <div className="space-y-3">
          {notifications.map((notification) => (
            <Card 
              key={notification.id} 
              className={cn(
                "transition-all duration-200 hover:shadow-md cursor-pointer",
                !notification.read && "border-l-4 border-l-accent bg-accent/5"
              )}
            >
              <CardContent className="p-4">
                <div className="flex items-start space-x-4">
                  <div className="flex-shrink-0 mt-1">
                    {getNotificationIcon(notification.type, notification.category)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-1">
                      <h3 className={cn(
                        "font-semibold text-foreground",
                        !notification.read && "font-bold"
                      )}>
                        {notification.title}
                      </h3>
                      <div className="flex items-center space-x-2 ml-4">
                        <Badge variant="outline" className="text-xs">
                          {getCategoryName(notification.category)}
                        </Badge>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-accent rounded-full" />
                        )}
                      </div>
                    </div>
                    
                    <p className="text-sm text-muted-foreground mb-2">
                      {notification.message}
                    </p>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        {notification.time}
                      </span>
                      <div className="flex items-center space-x-2">
                        <Button variant="ghost" size="sm" className="text-xs">
                          Подробнее
                        </Button>
                        {!notification.read && (
                          <Button variant="ghost" size="sm" className="text-xs">
                            Отметить прочитанным
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Empty State (when no notifications) */}
        {notifications.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                Уведомлений пока нет
              </h3>
              <p className="text-sm text-muted-foreground">
                Здесь будут появляться важные обновления по вашим заявкам
              </p>
            </CardContent>
          </Card>
        )}

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Bell className="h-5 w-5 text-accent" />
              <span>Настройки уведомлений</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                <div>
                  <h4 className="font-medium">Email уведомления</h4>
                  <p className="text-sm text-muted-foreground">
                    Получать важные обновления на почту
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  Включено
                </Button>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                <div>
                  <h4 className="font-medium">SMS уведомления</h4>
                  <p className="text-sm text-muted-foreground">
                    Получать критически важные уведомления по SMS
                  </p>
                </div>
                <Button variant="ghost" size="sm">
                  Отключено
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function cn(...classes: string[]) {
  return classes.filter(Boolean).join(' ');
}