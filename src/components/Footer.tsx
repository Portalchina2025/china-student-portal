import { Mail, Phone, MapPin, Globe } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-card border-t mt-auto">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Контактная информация */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Контакты</h3>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4" />
                <a href="mailto:info@chinaportal.com" className="hover:text-foreground">
                  info@chinaportal.com
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4" />
                <a href="tel:+1234567890" className="hover:text-foreground">
                  +1 (234) 567-890
                </a>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span>Москва, Россия</span>
              </div>
            </div>
          </div>

          {/* Полезные ссылки */}
          <div>
            <h3 className="font-semibold text-lg mb-4">Полезные ссылки</h3>
            <div className="space-y-2 text-sm text-muted-foreground">
              <a href="/files" className="block hover:text-foreground">
                Полезные файлы
              </a>
              <a href="/visa" className="block hover:text-foreground">
                Виза
              </a>
              <a href="/exchange" className="block hover:text-foreground">
                Обмен валюты
              </a>
              <a href="/partner" className="block hover:text-foreground">
                Стать партнером
              </a>
            </div>
          </div>

          {/* О компании */}
          <div>
            <h3 className="font-semibold text-lg mb-4">О нас</h3>
            <p className="text-sm text-muted-foreground">
              China Student Portal - профессиональная платформа для поступления в китайские университеты.
              Мы помогаем студентам реализовать их образовательные цели.
            </p>
          </div>
        </div>

        <div className="border-t mt-8 pt-6 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} China Student Portal. Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}
