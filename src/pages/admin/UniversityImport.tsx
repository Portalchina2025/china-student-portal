import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, CheckCircle, XCircle, AlertTriangle, Download, BarChart3 } from "lucide-react";
import { parseCSV, validateUniversityData, UniversityImportRow, ParseResult } from "@/utils/csvParser";
import { useUniversityImport } from "@/hooks/useUniversityImport";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function UniversityImport() {
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [importReport, setImportReport] = useState<any>(null);
  const [step, setStep] = useState<'upload' | 'preview' | 'result'>('upload');

  const { importUniversities, isImporting, progress } = useUniversityImport();
  const { toast } = useToast();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setImportReport(null);

    try {
      const result = await parseCSV(selectedFile);

      if (result.errors.length > 0) {
        toast({
          title: "Ошибки парсинга",
          description: result.errors.join(', '),
          variant: "destructive"
        });
        return;
      }

      const validated = validateUniversityData(result.data);
      setParseResult(validated);
      setStep('preview');

      if (validated.warnings.length > 0) {
        toast({
          title: "Предупреждения",
          description: `Найдено ${validated.warnings.length} предупреждений`,
          variant: "default"
        });
      }
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleImport = async () => {
    if (!parseResult || parseResult.data.length === 0) return;

    try {
      const report = await importUniversities(parseResult.data);
      setImportReport(report);
      setStep('result');

      toast({
        title: "Импорт завершен",
        description: `Добавлено: ${report.inserted}, Обновлено: ${report.updated}, Ошибок: ${report.failed}`,
      });
    } catch (error: any) {
      toast({
        title: "Ошибка импорта",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleReset = () => {
    setFile(null);
    setParseResult(null);
    setImportReport(null);
    setStep('upload');
  };

  const handleGoToUniversities = () => {
    navigate('/admin/universities');
  };

  const downloadTemplate = () => {
    const template = `university_id,name_en,city,university_description,dormitory_description,rooms,room_options
1,Beijing Language and Culture University,Пекин,Самый ориентированный на иностранцев вуз Китая,Несколько международных общежитий,Одноместные и двухместные комнаты,С ванной
2,Peking University,Пекин,Престижный национальный университет,Общежития для иностранных студентов,Двух- и трёхместные,Есть интернет`;

    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'universities_template.csv';
    link.click();
  };

  return (
    <AdminLayout currentPage="universities">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Импорт университетов</h1>
            <p className="text-muted-foreground">
              Массовая загрузка университетов из CSV файла
            </p>
          </div>
          <Button variant="outline" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Скачать шаблон CSV
          </Button>
        </div>

        {/* Upload Step */}
        {step === 'upload' && (
          <Card>
            <CardHeader>
              <CardTitle>Загрузить файл</CardTitle>
              <CardDescription>
                CSV файл с данными университетов
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-8">
                <div className="border-2 border-dashed rounded-lg p-12 text-center flex flex-col items-center justify-center">
                  <Upload className="h-16 w-16 text-primary mb-4 opacity-80" />
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={handleFileChange}
                    className="max-w-xs"
                  />
                  <p className="text-sm text-muted-foreground mt-4">
                    или перетащите файл сюда
                  </p>
                </div>

                <Alert>
                  <FileText className="h-5 w-5" />
                  <AlertDescription className="space-y-3">
                    <strong className="block text-base">Формат файла:</strong>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="bg-secondary px-3 py-1.5 rounded font-mono text-sm font-semibold">university_id</span>
                        <span className="text-sm">уникальный ID (если указан, существующие записи будут обновлены)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-secondary px-3 py-1.5 rounded font-mono text-sm font-semibold">name_en</span>
                        <span className="text-sm">название университета (обязательное поле)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-secondary px-3 py-1.5 rounded font-mono text-sm font-semibold">city</span>
                        <span className="text-sm">город</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-secondary px-3 py-1.5 rounded font-mono text-sm font-semibold">university_description</span>
                        <span className="text-sm">описание университета</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-secondary px-3 py-1.5 rounded font-mono text-sm font-semibold">dormitory_description</span>
                        <span className="text-sm">описание общежития</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-secondary px-3 py-1.5 rounded font-mono text-sm font-semibold">rooms</span>
                        <span className="text-sm">типы комнат</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="bg-secondary px-3 py-1.5 rounded font-mono text-sm font-semibold">room_options</span>
                        <span className="text-sm">опции комнат</span>
                      </div>
                    </div>
                  </AlertDescription>
                </Alert>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Preview Step */}
        {step === 'preview' && parseResult && (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Предпросмотр данных</CardTitle>
                <CardDescription>
                  Проверьте данные перед импортом. Найдено записей: {parseResult.data.length}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {parseResult.warnings.length > 0 && (
                    <Alert>
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        <strong>Предупреждения ({parseResult.warnings.length}):</strong>
                        <ul className="list-disc list-inside mt-2 text-sm">
                          {parseResult.warnings.slice(0, 5).map((warning, i) => (
                            <li key={i}>{warning}</li>
                          ))}
                          {parseResult.warnings.length > 5 && (
                            <li>...и еще {parseResult.warnings.length - 5}</li>
                          )}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  <div className="border rounded-lg overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ID</TableHead>
                          <TableHead>Название</TableHead>
                          <TableHead>Город</TableHead>
                          <TableHead>О вузе</TableHead>
                          <TableHead>Общежитие</TableHead>
                          <TableHead>Комнаты</TableHead>
                          <TableHead>Опции</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parseResult.data.slice(0, 10).map((row, i) => (
                          <TableRow key={i}>
                            <TableCell className="text-xs">{row.university_id || '-'}</TableCell>
                            <TableCell className="text-xs max-w-[150px] truncate">{row.name_en}</TableCell>
                            <TableCell className="text-xs">{row.city || '-'}</TableCell>
                            <TableCell className="text-xs max-w-[150px] truncate">{row.university_description?.substring(0, 30) || '-'}</TableCell>
                            <TableCell className="text-xs max-w-[150px] truncate">{row.dormitory_description?.substring(0, 30) || '-'}</TableCell>
                            <TableCell className="text-xs max-w-[120px] truncate">{row.rooms || '-'}</TableCell>
                            <TableCell className="text-xs max-w-[120px] truncate">{row.room_options || '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {parseResult.data.length > 10 && (
                    <p className="text-sm text-muted-foreground text-center">
                      Показано 10 из {parseResult.data.length} записей
                    </p>
                  )}

                  <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={handleReset}>
                      Отмена
                    </Button>
                    <Button onClick={handleImport} disabled={isImporting}>
                      {isImporting ? "Импорт..." : `Импортировать ${parseResult.data.length} записей`}
                    </Button>
                  </div>

                  {isImporting && (
                    <div className="space-y-2">
                      <Progress value={progress} />
                      <p className="text-sm text-center text-muted-foreground">
                        Импорт: {Math.round(progress)}%
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* Result Step */}
        {step === 'result' && importReport && (
          <Card>
            <CardHeader>
              <CardTitle>Результат импорта</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <BarChart3 className="h-8 w-8 mx-auto text-slate-500 mb-2" />
                        <div className="text-2xl font-bold">{importReport.total}</div>
                        <div className="text-sm text-muted-foreground">Всего</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <CheckCircle className="h-8 w-8 mx-auto text-green-500 mb-2" />
                        <div className="text-2xl font-bold">{importReport.inserted}</div>
                        <div className="text-sm text-muted-foreground">Добавлено</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <CheckCircle className="h-8 w-8 mx-auto text-blue-500 mb-2" />
                        <div className="text-2xl font-bold">{importReport.updated}</div>
                        <div className="text-sm text-muted-foreground">Обновлено</div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <XCircle className="h-8 w-8 mx-auto text-red-500 mb-2" />
                        <div className="text-2xl font-bold">{importReport.failed}</div>
                        <div className="text-sm text-muted-foreground">Ошибок</div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {importReport.errors.length > 0 && (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>Ошибки импорта:</strong>
                      <ul className="list-disc list-inside mt-2 text-sm">
                        {importReport.errors.slice(0, 10).map((error: string, i: number) => (
                          <li key={i}>{error}</li>
                        ))}
                        {importReport.errors.length > 10 && (
                          <li>...и еще {importReport.errors.length - 10} ошибок</li>
                        )}
                      </ul>
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-end">
                  <Button onClick={handleGoToUniversities}>
                    К университетам
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
