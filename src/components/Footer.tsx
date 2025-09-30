import { Mail, Phone, MapPin } from "lucide-react";
import { Separator } from "@/components/ui/separator";

export default function Footer() {
  return (
    <footer className="mt-auto">
      <Separator className="my-0" />
      <div className="bg-muted/30">
        <div className="container mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            {/* Контактная информация */}
            <div>
              <h3 className="font-semibold text-base mb-4 text-foreground">Контакты</h3>
              <div className="space-y-3 text-sm text-muted-foreground">
                <div className="flex items-start gap-3">
                  <Mail className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <a href="mailto:info@chinaportal.com" className="hover:text-foreground transition-colors">
                    info@chinaportal.com
                  </a>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <a href="tel:+1234567890" className="hover:text-foreground transition-colors">
                    +1 (234) 567-890
                  </a>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>Москва, Россия</span>
                </div>
              </div>
            </div>

            {/* Полезные ссылки */}
            <div>
              <h3 className="font-semibold text-base mb-4 text-foreground">Полезные ссылки</h3>
              <div className="space-y-2.5 text-sm text-muted-foreground">
                <a href="/files" className="block hover:text-foreground transition-colors">
                  Полезные файлы
                </a>
                <a href="/visa" className="block hover:text-foreground transition-colors">
                  Виза
                </a>
                <a href="/exchange" className="block hover:text-foreground transition-colors">
                  Обмен валюты
                </a>
                <a href="/partner" className="block hover:text-foreground transition-colors">
                  Стать партнером
                </a>
              </div>
            </div>

            {/* О компании */}
            <div>
              <h3 className="font-semibold text-base mb-4 text-foreground">О нас</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                China Student Portal - профессиональная платформа для поступления в китайские университеты.
                Мы помогаем студентам реализовать их образовательные цели.
              </p>
            </div>
          </div>

          <Separator className="my-8" />
          
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; {new Date().getFullYear()} China Student Portal. Все права защищены.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
