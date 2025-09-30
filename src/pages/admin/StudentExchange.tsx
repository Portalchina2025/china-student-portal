import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { 
  CreditCard, 
  Download, 
  ExternalLink, 
  TrendingUp, 
  AlertCircle,
  MessageCircle
} from "lucide-react";

const paymentMethods = [
  {
    name: "UnionPay (银联)",
    description: "Китайская платежная система",
    pros: ["Принимается везде в Китае", "Низкие комиссии", "Быстрые переводы"],
    cons: ["Нужна китайская карта", "Сложное оформление для иностранцев"],
    recommended: true
  },
  {
    name: "Alipay (支付宝)",
    description: "Мобильные платежи от Alibaba",
    pros: ["Удобное мобильное приложение", "Широкое распространение", "Бонусы и скидки"],
    cons: ["Нужна привязка к китайскому банку", "Ограничения для иностранцев"],
    recommended: true
  },
  {
    name: "WeChat Pay (微信支付)",
    description: "Платежная система от Tencent",
    pros: ["Интеграция с WeChat", "Повсеместное использование", "Удобный QR-код"],
    cons: ["Сложная верификация", "Нужен китайский номер"],
    recommended: true
  },
  {
    name: "Международные карты",
    description: "Visa, Mastercard, МИР",
    pros: ["Легко получить в России", "Знакомый интерфейс", "Поддержка банков"],
    cons: ["Высокие комиссии", "Не везде принимают", "Могут блокировать"],
    recommended: false
  }
];

const exchangeRates = [
  { currency: "USD", rate: "7.25", change: "+0.15", trend: "up" },
  { currency: "EUR", rate: "7.89", change: "-0.08", trend: "down" },
  { currency: "RUB", rate: "0.078", change: "+0.002", trend: "up" },
];

export default function StudentExchange() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [studentName, setStudentName] = useState("");

  useEffect(() => {
    const fetchStudent = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', studentId)
        .single();
      
      if (data) {
        setStudentName(data.full_name);
      }
    };
    
    if (studentId) {
      fetchStudent();
    }
  }, [studentId]);

  return (
    <Layout
      currentPage="exchange"
      adminViewMode={{
        studentName,
        onBackToAdmin: () => navigate('/admin/students')
      }}
    >
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-foreground">Обмен денежных средств</h1>
          <p className="text-muted-foreground">
            Все о платежных системах и обмене валют в Китае
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Payment Methods */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <CreditCard className="h-5 w-5 text-accent" />
                  <span>Способы оплаты в Китае</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {paymentMethods.map((method, index) => (
                  <div 
                    key={index}
                    className={`p-4 rounded-lg border ${
                      method.recommended 
                        ? 'border-accent/30 bg-accent/5' 
                        : 'border-border bg-card/50'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center space-x-2 mb-1">
                          <h3 className="font-semibold text-foreground">{method.name}</h3>
                          {method.recommended && (
                            <Badge variant="default" className="text-xs">Рекомендуется</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">{method.description}</p>
                      </div>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-4 mt-3">
                      <div>
                        <h4 className="text-sm font-medium text-green-600 mb-2">Преимущества:</h4>
                        <ul className="text-xs space-y-1">
                          {method.pros.map((pro, i) => (
                            <li key={i} className="flex items-start space-x-1">
                              <span className="text-green-500 mt-0.5">•</span>
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-amber-600 mb-2">Недостатки:</h4>
                        <ul className="text-xs space-y-1">
                          {method.cons.map((con, i) => (
                            <li key={i} className="flex items-start space-x-1">
                              <span className="text-amber-500 mt-0.5">•</span>
                              <span>{con}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Exchange Tips */}
            <Card>
              <CardHeader>
                <CardTitle>Советы по обмену валют</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="p-3 bg-green-50 rounded-lg border border-green-200 dark:bg-green-950/20 dark:border-green-800">
                      <h4 className="font-medium text-green-800 dark:text-green-200 mb-1">Выгодно</h4>
                      <ul className="text-sm text-green-700 dark:text-green-300 space-y-1">
                        <li>• Банки Китая (лучший курс)</li>
                        <li>• Официальные обменники</li>
                        <li>• Банкоматы в аэропорту</li>
                      </ul>
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="p-3 bg-red-50 rounded-lg border border-red-200 dark:bg-red-950/20 dark:border-red-800">
                      <h4 className="font-medium text-red-800 dark:text-red-200 mb-1">Избегать</h4>
                      <ul className="text-sm text-red-700 dark:text-red-300 space-y-1">
                        <li>• Уличные обменники</li>
                        <li>• Отели (плохой курс)</li>
                        <li>• Неофициальные лица</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-accent/10 rounded-lg border border-accent/20">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="h-5 w-5 text-accent mt-0.5" />
                    <div>
                      <h4 className="font-medium text-accent mb-1">Важно помнить</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        <li>• В Китае практически безналичная экономика</li>
                        <li>• Наличные нужны только в редких случаях</li>
                        <li>• Обязательно оформите местную карту в первые дни</li>
                        <li>• Всегда имейте при себе документы для валютных операций</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Exchange Rates & Exchanger Contact */}
          <div className="space-y-6">
            {/* Current Rates */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <TrendingUp className="h-5 w-5 text-accent" />
                  <span>Курсы валют CNY</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {exchangeRates.map((rate, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                        <span className="text-xs font-bold">{rate.currency}</span>
                      </div>
                      <div>
                        <div className="font-semibold">{rate.rate}</div>
                        <div className={`text-xs flex items-center ${
                          rate.trend === 'up' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {rate.change}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                <div className="text-xs text-muted-foreground text-center pt-2">
                  Обновлено: сегодня в 14:30
                </div>
              </CardContent>
            </Card>

            {/* Exchanger Contact */}
            <Card className="border-accent/20">
              <CardHeader>
                <CardTitle className="text-accent">Наш обменник</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Выгодный курс обмена валют с быстрой доставкой в Китае
                </p>
                
                <div className="space-y-3">
                  <div className="p-3 bg-accent/5 rounded-lg border border-accent/20">
                    <h4 className="font-medium text-accent mb-2">Наши преимущества:</h4>
                    <ul className="text-sm space-y-1">
                      <li>• Курс выгоднее банковского на 2-3%</li>
                      <li>• Доставка по всему Китаю</li>
                      <li>• Работаем 7 дней в неделю</li>
                      <li>• Безопасные сделки</li>
                    </ul>
                  </div>
                </div>

                <Button className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Связаться в Telegram
                </Button>
                
                <div className="text-xs text-muted-foreground text-center">
                  @china_exchange_bot
                </div>
              </CardContent>
            </Card>

            {/* Useful Files */}
            <Card>
              <CardHeader>
                <CardTitle>Полезные материалы</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button variant="outline" className="w-full justify-between">
                  <span>Гид по платежам в Китае</span>
                  <Download className="h-4 w-4" />
                </Button>
                
                <Button variant="outline" className="w-full justify-between">
                  <span>Как открыть банковский счет</span>
                  <Download className="h-4 w-4" />
                </Button>
                
                <Button variant="outline" className="w-full justify-between">
                  <span>Налоги и валютное законодательство</span>
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
