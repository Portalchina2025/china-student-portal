import { FC } from 'react';
import { BookOpen } from 'lucide-react';

import { cn } from '@shared/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@shared/ui/card';
import { Switch } from '@shared/ui/switch';
import {
  useSetStudentModuleAccess,
  useStudentModulesAccess,
} from '@entities/admission/hooks/useAdminAdmission';

interface StudentModuleAccessManagerProps {
  studentId: string;
}

const StudentModuleAccessManager: FC<StudentModuleAccessManagerProps> = ({
  studentId,
}) => {
  const { data: modules, isLoading } = useStudentModulesAccess(studentId);
  const setAccessMutation = useSetStudentModuleAccess();

  const handleToggle = (moduleId: string, currentValue: boolean | null, globalVisible: boolean) => {
    // Определяем текущее состояние и переключаем на противоположное
    const currentEnabled = currentValue !== null ? currentValue : globalVisible;
    setAccessMutation.mutate({
      studentId,
      moduleId,
      isEnabled: !currentEnabled,
    });
  };

  // Определяем, включен ли модуль для студента
  const isModuleEnabled = (personalAccess: boolean | null, globalVisible: boolean): boolean => {
    return personalAccess !== null ? personalAccess : globalVisible;
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-5 w-5 text-accent" />
            Поступление - Модули
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="animate-pulse space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-muted rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!modules || modules.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BookOpen className="h-5 w-5 text-accent" />
            Поступление - Модули
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            Модули курса не созданы
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="h-5 w-5 text-accent" />
          Поступление - Модули
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {modules.map((module, index) => {
            const enabled = isModuleEnabled(module.personalAccess, module.is_visible);
            const isUpdating =
              setAccessMutation.isPending &&
              setAccessMutation.variables?.moduleId === module.id;

            return (
              <div
                key={module.id}
                className={cn(
                  'flex items-center justify-between p-3 rounded-lg border transition-colors',
                  enabled ? 'bg-card' : 'bg-muted/50'
                )}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div
                    className={cn(
                      'w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium flex-shrink-0',
                      enabled
                        ? 'bg-accent/10 text-accent'
                        : 'bg-muted text-muted-foreground'
                    )}
                  >
                    {index}
                  </div>
                  <p
                    className={cn(
                      'text-sm font-medium truncate',
                      !enabled && 'text-muted-foreground'
                    )}
                  >
                    {module.name}
                  </p>
                </div>

                <Switch
                  checked={enabled}
                  onCheckedChange={() =>
                    handleToggle(module.id, module.personalAccess, module.is_visible)
                  }
                  disabled={isUpdating}
                />
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export { StudentModuleAccessManager };
