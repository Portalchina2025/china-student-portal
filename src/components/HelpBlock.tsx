import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function HelpBlock() {
  return (
    <Card className="bg-gradient-to-r from-accent/10 to-primary/10 border-accent/20">
      <CardContent className="p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between space-y-4 md:space-y-0">
          <div>
            <h3 className="font-semibold text-foreground">Нужна помощь?</h3>
            <p className="text-sm text-muted-foreground">
              Свяжитесь с вашим менеджером по любым вопросам
            </p>
          </div>
          <Button
            variant="outline"
            className="border-accent text-accent hover:bg-accent hover:text-accent-foreground"
            onClick={() => window.open('https://t.me/portalchina_support', '_blank')}
          >
            Связаться с менеджером
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
