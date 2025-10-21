import { useState, useEffect } from "react";
import Layout from "@/components/Layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Download,
  ExternalLink,
  AlertCircle,
  MessageCircle,
  Smartphone,
  FileText
} from "lucide-react";
import { useAdminViewMode } from "@/hooks/useAdminViewMode";
import { supabase } from "@/integrations/supabase/client";

const paymentMethods = [
  {
    name: "UnionPay (银联)",
    description: "Китайская платежная система",
    pros: ["Принимается везде в Китае", "Низкие комиссии", "Быстрые переводы"],
    cons: ["Нужна китайская карта", "Сложное оформление для иностранцев"],
    recommended: true,
    hasApp: true,
    androidLink: "#", // Ссылка будет позже
    iosLink: "#" // Ссылка будет позже
  },
  {
    name: "Alipay (支付宝)",
    description: "Мобильные платежи от Alibaba",
    pros: ["Удобное мобильное приложение", "Широкое распространение", "Бонусы и скидки"],
    cons: ["Нужна привязка к китайскому банку", "Ограничения для иностранцев"],
    recommended: true,
    hasApp: true,
    androidLink: "#", // Ссылка будет позже
    iosLink: "#" // Ссылка будет позже
  },
  {
    name: "WeChat Pay (微信支付)",
    description: "Платежная система от Tencent",
    pros: ["Интеграция с WeChat", "Повсеместное использование", "Удобный QR-код"],
    cons: ["Сложная верификация", "Нужен китайский номер"],
    recommended: true,
    hasApp: true,
    androidLink: "#", // Ссылка будет позже
    iosLink: "#" // Ссылка будет позже
  },
  {
    name: "Международные карты",
    description: "Visa, Mastercard, МИР",
    pros: ["Легко получить в России", "Знакомый интерфейс", "Поддержка банков"],
    cons: ["Высокие комиссии", "Не везде принимают", "Могут блокировать"],
    recommended: false,
    hasApp: false
  }
];

export default function CurrencyExchange() {
  const adminViewMode = useAdminViewMode();
  const [currencyFiles, setCurrencyFiles] = useState<any[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(true);
  const [telegramLink, setTelegramLink] = useState("");

  useEffect(() => {
    fetchCurrencyFiles();
    fetchTelegramLink();
  }, []);

  const fetchCurrencyFiles = async () => {
    setLoadingFiles(true);
    try {
      // Сначала получаем настройки обменника
      const { data: settings, error: settingsError } = await supabase
        .from('currency_exchange_info')
        .select('file_category_id')
        .single();

      if (settingsError && settingsError.code !== 'PGRST116') throw settingsError;

      // Если категория не выбрана, не загружаем файлы
      if (!settings?.file_category_id) {
        setCurrencyFiles([]);
        setLoadingFiles(false);
        return;
      }

      // Загружаем файлы из выбранной категории
      const { data, error } = await supabase
        .from('useful_files')
        .select('*')
        .eq('category', settings.file_category_id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setCurrencyFiles(data || []);
    } catch (error) {
      console.error('Error fetching currency files:', error);
    } finally {
      setLoadingFiles(false);
    }
  };

  const fetchTelegramLink = async () => {
    try {
      const { data, error } = await supabase
        .from('currency_exchange_info')
        .select('telegram_contact')
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      if (data) {
        setTelegramLink(data.telegram_contact || '');
      }
    } catch (error) {
      console.error('Error fetching telegram link:', error);
    }
  };

  const handleDownloadFile = async (file: any) => {
    try {
      const { data, error } = await supabase.storage
        .from(file.s3_bucket)
        .download(file.s3_key);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = file.name;
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      URL.revokeObjectURL(url);

      // Increment download count
      await supabase
        .from('useful_files')
        .update({ downloads: (file.downloads || 0) + 1 })
        .eq('id', file.id);
    } catch (error) {
      console.error('Error downloading file:', error);
    }
  };

  return (
    <Layout adminViewMode={adminViewMode || undefined}>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-lg font-bold text-foreground">Обмен денежных средств</h1>
          <p className="text-muted-foreground">
            Все о платежных системах и обмене валют в Китае
          </p>
        </div>

        {/* Основной ряд: Способы оплаты и правая колонка */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Payment Methods - левая половина */}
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
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <h3 className="font-semibold text-foreground text-sm">{method.name}</h3>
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

                  {/* Кнопки скачивания приложения */}
                  {method.hasApp && (
                    <div className="mt-4 pt-4 border-t">
                      <div className="flex items-center gap-2">
                        <Smartphone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Скачать приложение:</span>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => window.open(method.androidLink, '_blank')}
                        >
                          <svg className="h-4 w-4 mr-1" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.94 11.94 0 00-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85l1.84 3.18C2.92 10.88 1 13.94 1 17.34h22c0-3.4-1.92-6.46-5.4-7.86M7.25 15.5c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25m9.5 0c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25"/>
                          </svg>
                          Android
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1"
                          onClick={() => window.open(method.iosLink, '_blank')}
                        >
                          <svg className="h-4 w-4 mr-1" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
                          </svg>
                          iOS
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Правая колонка - вертикальный стек */}
          <div className="space-y-6">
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
                  <div className="p-4 bg-accent/5 rounded-lg border border-accent/20">
                    <h4 className="font-medium text-accent mb-3 text-sm">Наши преимущества:</h4>
                    <ul className="text-sm space-y-2">
                      <li className="flex items-start space-x-2">
                        <span className="text-accent mt-0.5">•</span>
                        <span>Курс выгоднее банковского на 2-3%</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-accent mt-0.5">•</span>
                        <span>Доставка по всему Китаю</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-accent mt-0.5">•</span>
                        <span>Работаем 7 дней в неделю</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <span className="text-accent mt-0.5">•</span>
                        <span>Безопасные сделки</span>
                      </li>
                    </ul>
                  </div>
                </div>

                <Button
                  className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                  onClick={() => telegramLink && window.open(telegramLink, '_blank')}
                  disabled={!telegramLink}
                >
                  <MessageCircle className="h-4 w-4 mr-2" />
                  Связаться в Telegram
                </Button>
              </CardContent>
            </Card>

            {/* Exchange Tips */}
            <Card>
              <CardHeader>
                <CardTitle>Советы по обмену валют</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="p-3 bg-green-50 rounded-lg border border-green-200 dark:bg-green-950/20 dark:border-green-800">
                      <h4 className="font-medium text-green-800 dark:text-green-200 mb-1 text-sm">Выгодно</h4>
                      <ul className="text-sm text-green-700 dark:text-green-300 space-y-1">
                        <li>• Банки Китая (лучший курс)</li>
                        <li>• Официальные обменники</li>
                        <li>• Банкоматы в аэропорту</li>
                      </ul>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="p-3 bg-red-50 rounded-lg border border-red-200 dark:bg-red-950/20 dark:border-red-800">
                      <h4 className="font-medium text-red-800 dark:text-red-200 mb-1 text-sm">Избегать</h4>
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
                      <h4 className="font-medium text-accent mb-1 text-sm">Важно помнить</h4>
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

            {/* Useful Files */}
            <Card>
              <CardHeader>
                <CardTitle>Полезные материалы</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {loadingFiles ? (
                  <div className="text-center py-4 text-muted-foreground text-sm">
                    Загрузка...
                  </div>
                ) : currencyFiles.length === 0 ? (
                  <div className="text-center py-4 text-muted-foreground text-sm">
                    Файлов пока нет
                  </div>
                ) : (
                  currencyFiles.map((file) => (
                    <Button
                      key={file.id}
                      variant="outline"
                      className="w-full justify-between"
                      onClick={() => handleDownloadFile(file)}
                    >
                      <div className="flex items-center gap-2 truncate flex-1">
                        <FileText className="h-4 w-4 flex-shrink-0" />
                        <span className="truncate">{file.name}</span>
                      </div>
                      <Download className="h-4 w-4 flex-shrink-0" />
                    </Button>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}