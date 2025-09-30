import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Search,
  Eye,
  Mail,
  Phone,
  MapPin,
  Plus,
  Upload,
  Download,
  Trash2,
  ExternalLink,
  ChevronDown,
  Filter,
  University,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDocuments } from "@/hooks/useDocuments";
import { DocumentUploadDialog } from "@/components/DocumentUploadDialog";

export default function AdminStudents() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"name" | "status" | "city" | "country">("name");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [filterCities, setFilterCities] = useState<string[]>([]);
  const [filterCountries, setFilterCountries] = useState<string[]>([]);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const [isApplicationDialogOpen, setIsApplicationDialogOpen] = useState(false);
  const [universities, setUniversities] = useState<any[]>([]);
  const [newApplication, setNewApplication] = useState({
    university_id: "",
    program: "",
    priority: "medium"
  });

  const { 
    documents: studentDocuments, 
    loading: documentsLoading, 
    fetchDocuments, 
    uploadDocument, 
    downloadDocument,
    deleteDocument,
    uploading 
  } = useDocuments(selectedStudent?.id);

  // Create student form
  const [newStudent, setNewStudent] = useState({
    email: "",
    full_name: "",
  });

  useEffect(() => {
    fetchStudents();
    fetchUniversities();
  }, []);

  const fetchUniversities = async () => {
    const { data, error } = await supabase
      .from('universities')
      .select('id, name, programs')
      .order('name');
    
    if (!error && data) {
      setUniversities(data);
    }
  };

  const fetchStudents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        dormitory_requests(id, status, enabled_for_student),
        transfer_requests(id, status, enabled_for_student)
      `)
      .eq('role', 'student')
      .order('created_at', { ascending: false });

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      setStudents(data || []);
    }
    setLoading(false);
  };

  const handleSave = async () => {
    if (!selectedStudent) return;
    
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: selectedStudent.full_name,
        email: selectedStudent.email,
        phone: selectedStudent.phone,
        city: selectedStudent.city,
        country: selectedStudent.country,
        birth_date: selectedStudent.birth_date,
        status: selectedStudent.status,
        comment: selectedStudent.comment
      })
      .eq('id', selectedStudent.id);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Профиль обновлен" });
      setEditMode(false);
      fetchStudents();
    }
  };

  const toggleService = async (studentId: string, service: 'dormitory' | 'transfer', enabled: boolean) => {
    const table = service === 'dormitory' ? 'dormitory_requests' : 'transfer_requests';
    
    const { error } = await supabase
      .from(table)
      .update({ enabled_for_student: enabled })
      .eq('student_id', studentId);

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: `Услуга ${enabled ? 'включена' : 'отключена'}` });
      fetchStudents();
    }
  };

  const getStatusBadge = (status: string) => {
    const variants = {
      active: { variant: "default" as const, label: "Активный" },
      pending: { variant: "secondary" as const, label: "Ожидает" },
      completed: { variant: "outline" as const, label: "Завершено" }
    };
    return variants[status as keyof typeof variants] || variants.pending;
  };

  // Get unique values for filters
  const uniqueCities = Array.from(new Set(students.map(s => s.city).filter(Boolean))).sort();
  const uniqueCountries = Array.from(new Set(students.map(s => s.country).filter(Boolean))).sort();
  const uniqueStatuses = [
    { value: "active", label: "Активный" },
    { value: "pending", label: "Ожидание" },
    { value: "completed", label: "Завершено" }
  ];

  const filteredStudents = students
    .filter(student => {
      const matchesSearch = 
        student.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.city?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.country?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = filterStatus.length === 0 || filterStatus.includes(student.status);
      const matchesCity = filterCities.length === 0 || filterCities.includes(student.city);
      const matchesCountry = filterCountries.length === 0 || filterCountries.includes(student.country);
      
      return matchesSearch && matchesStatus && matchesCity && matchesCountry;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortBy === "name") {
        comparison = (a.full_name || "").localeCompare(b.full_name || "");
      } else if (sortBy === "city") {
        comparison = (a.city || "").localeCompare(b.city || "");
      } else if (sortBy === "country") {
        comparison = (a.country || "").localeCompare(b.country || "");
      } else if (sortBy === "status") {
        comparison = (a.status || "").localeCompare(b.status || "");
      }
      return sortOrder === "asc" ? comparison : -comparison;
    });

  const activeFiltersCount = filterStatus.length + filterCities.length + filterCountries.length;

  const clearAllFilters = () => {
    setFilterStatus([]);
    setFilterCities([]);
    setFilterCountries([]);
    setSearchTerm("");
  };

  const toggleFilter = (value: string, currentFilters: string[], setFilters: (filters: string[]) => void) => {
    if (currentFilters.includes(value)) {
      setFilters(currentFilters.filter(f => f !== value));
    } else {
      setFilters([...currentFilters, value]);
    }
  };

  const handleCreateStudent = async () => {
    setCreateLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-student', {
        body: newStudent,
      });

      if (error) throw error;

      toast({
        title: "Успешно",
        description: "Студент создан, учетные данные отправлены на email",
      });

      setIsCreateDialogOpen(false);
      setNewStudent({
        email: "",
        full_name: "",
      });
      fetchStudents();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setCreateLoading(false);
    }
  };

  const handleCreateApplication = async () => {
    if (!selectedStudent || !newApplication.university_id || !newApplication.program) {
      toast({ title: "Ошибка", description: "Заполните все поля", variant: "destructive" });
      return;
    }

    const { error } = await supabase.from('applications').insert({
      student_id: selectedStudent.id,
      university_id: newApplication.university_id,
      program: newApplication.program,
      priority: newApplication.priority,
      status: 'pending',
      progress: 0
    });

    if (error) {
      toast({ title: "Ошибка", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Успешно", description: "Заявка создана" });
      setIsApplicationDialogOpen(false);
      setNewApplication({ university_id: "", program: "", priority: "medium" });
    }
  };

  return (
    <AdminLayout currentPage="students">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Студенты</h1>
            <p className="text-muted-foreground mt-1">Управление профилями и заявками студентов</p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Создать студента
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Новый студент</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Email *</Label>
                  <Input
                    type="email"
                    value={newStudent.email}
                    onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label>ФИО *</Label>
                  <Input
                    value={newStudent.full_name}
                    onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
                    required
                  />
                </div>
                <Button 
                  onClick={handleCreateStudent} 
                  className="w-full"
                  disabled={createLoading || !newStudent.email || !newStudent.full_name}
                >
                  {createLoading ? "Создание..." : "Создать и отправить email"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters and Search Bar */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4">
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Поиск по имени, email, городу, стране..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Filters Row */}
              <div className="flex flex-wrap items-center gap-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-muted-foreground">Фильтры:</span>
                
                {/* Status Filter */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2">
                      Статус
                      {filterStatus.length > 0 && (
                        <Badge variant="secondary" className="px-1 py-0 text-xs">
                          {filterStatus.length}
                        </Badge>
                      )}
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48 p-3" align="start">
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Статус</h4>
                      {uniqueStatuses.map(status => (
                        <div key={status.value} className="flex items-center space-x-2">
                          <Checkbox
                            id={`status-${status.value}`}
                            checked={filterStatus.includes(status.value)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setFilterStatus([...filterStatus, status.value]);
                              } else {
                                setFilterStatus(filterStatus.filter(f => f !== status.value));
                              }
                            }}
                          />
                          <label
                            htmlFor={`status-${status.value}`}
                            className="text-sm font-normal cursor-pointer"
                          >
                            {status.label}
                          </label>
                        </div>
                      ))}
                    </div>
                  </PopoverContent>
                </Popover>

                {/* City Filter */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2">
                      Город
                      {filterCities.length > 0 && (
                        <Badge variant="secondary" className="px-1 py-0 text-xs">
                          {filterCities.length}
                        </Badge>
                      )}
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48 p-3 max-h-64 overflow-y-auto" align="start">
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Город</h4>
                      {uniqueCities.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Нет данных</p>
                      ) : (
                        uniqueCities.map(city => (
                          <div key={city} className="flex items-center space-x-2">
                            <Checkbox
                              id={`city-${city}`}
                              checked={filterCities.includes(city)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setFilterCities([...filterCities, city]);
                                } else {
                                  setFilterCities(filterCities.filter(f => f !== city));
                                }
                              }}
                            />
                            <label
                              htmlFor={`city-${city}`}
                              className="text-sm font-normal cursor-pointer"
                            >
                              {city}
                            </label>
                          </div>
                        ))
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                {/* Country Filter */}
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2">
                      Страна
                      {filterCountries.length > 0 && (
                        <Badge variant="secondary" className="px-1 py-0 text-xs">
                          {filterCountries.length}
                        </Badge>
                      )}
                      <ChevronDown className="h-3 w-3" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-48 p-3 max-h-64 overflow-y-auto" align="start">
                    <div className="space-y-2">
                      <h4 className="font-medium text-sm">Страна</h4>
                      {uniqueCountries.length === 0 ? (
                        <p className="text-sm text-muted-foreground">Нет данных</p>
                      ) : (
                        uniqueCountries.map(country => (
                          <div key={country} className="flex items-center space-x-2">
                            <Checkbox
                              id={`country-${country}`}
                              checked={filterCountries.includes(country)}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setFilterCountries([...filterCountries, country]);
                                } else {
                                  setFilterCountries(filterCountries.filter(f => f !== country));
                                }
                              }}
                            />
                            <label
                              htmlFor={`country-${country}`}
                              className="text-sm font-normal cursor-pointer"
                            >
                              {country}
                            </label>
                          </div>
                        ))
                      )}
                    </div>
                  </PopoverContent>
                </Popover>

                {/* Sort */}
                <div className="flex items-center gap-2 ml-auto">
                  <span className="text-sm font-medium text-muted-foreground">Сортировка:</span>
                  <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
                    <SelectTrigger className="w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-background">
                      <SelectItem value="name">По имени</SelectItem>
                      <SelectItem value="status">По статусу</SelectItem>
                      <SelectItem value="country">По стране</SelectItem>
                      <SelectItem value="city">По городу</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
                  >
                    {sortOrder === "asc" ? "↑" : "↓"}
                  </Button>
                </div>

                {/* Clear Filters */}
                {activeFiltersCount > 0 && (
                  <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                    Сбросить ({activeFiltersCount})
                  </Button>
                )}
              </div>

              {/* Active Filters Badges */}
              {activeFiltersCount > 0 && (
                <div className="flex flex-wrap gap-2">
                  {filterStatus.map(status => (
                    <Badge key={status} variant="secondary" className="gap-1">
                      {uniqueStatuses.find(s => s.value === status)?.label}
                      <button
                        onClick={() => setFilterStatus(filterStatus.filter(f => f !== status))}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                  {filterCities.map(city => (
                    <Badge key={city} variant="secondary" className="gap-1">
                      {city}
                      <button
                        onClick={() => setFilterCities(filterCities.filter(f => f !== city))}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                  {filterCountries.map(country => (
                    <Badge key={country} variant="secondary" className="gap-1">
                      {country}
                      <button
                        onClick={() => setFilterCountries(filterCountries.filter(f => f !== country))}
                        className="ml-1 hover:text-destructive"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}

              {/* Results Count */}
              <div className="text-sm text-muted-foreground">
                Показано {filteredStudents.length} из {students.length} студентов
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Students Table */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Список студентов</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Студент</TableHead>
                  <TableHead>Контакты</TableHead>
                  <TableHead>Город</TableHead>
                  <TableHead>Статус</TableHead>
                  <TableHead>Прогресс</TableHead>
                  <TableHead>Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Загрузка...</TableCell>
                  </TableRow>
                ) : filteredStudents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">Студенты не найдены</TableCell>
                  </TableRow>
                ) : (
                  filteredStudents.map((student) => {
                    const handleRowClick = () => {
                      setSelectedStudent(student);
                      if (student.id) {
                        fetchDocuments();
                      }
                    };
                    
                    return (
                    <TableRow 
                      key={student.id}
                      className="cursor-pointer hover:bg-accent/50"
                    >
                      <TableCell onClick={handleRowClick}>
                        <div>
                          <p className="font-medium">{student.full_name}</p>
                          <p className="text-sm text-muted-foreground">
                            {student.birth_date ? new Date(student.birth_date).toLocaleDateString('ru-RU') : '-'}
                          </p>
                        </div>
                      </TableCell>
                      <TableCell onClick={handleRowClick}>
                        <div className="space-y-1">
                          <div className="flex items-center text-sm">
                            <Mail className="h-3 w-3 mr-1 text-muted-foreground" />
                            {student.email}
                          </div>
                          <div className="flex items-center text-sm">
                            <Phone className="h-3 w-3 mr-1 text-muted-foreground" />
                            {student.phone}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell onClick={handleRowClick}>
                        <div className="flex items-center text-sm">
                          <MapPin className="h-3 w-3 mr-1 text-muted-foreground" />
                          {student.city}
                        </div>
                      </TableCell>
                      <TableCell onClick={handleRowClick}>
                        <Badge {...getStatusBadge(student.status)}>
                          {getStatusBadge(student.status).label}
                        </Badge>
                      </TableCell>
                      <TableCell onClick={handleRowClick}>
                        <div className="flex items-center space-x-2">
                          <div className="w-full bg-secondary rounded-full h-2 max-w-[100px]">
                            <div
                              className="bg-accent h-2 rounded-full transition-all duration-300"
                              style={{ width: `${student.progress}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground">{student.progress}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/admin/students/${student.id}`);
                            }}
                            title="Посмотреть ЛК студента"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button 
                                size="sm" 
                                variant="ghost"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRowClick();
                                }}
                                title="Быстрый просмотр"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                          <DialogContent className="max-w-2xl">
                            <DialogHeader>
                              <DialogTitle>Профиль: {selectedStudent?.full_name}</DialogTitle>
                            </DialogHeader>
                            {selectedStudent && (
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-2">
                                    <Label>ФИО</Label>
                                    <Input 
                                      value={selectedStudent.full_name || ''} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, full_name: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Email</Label>
                                    <Input 
                                      value={selectedStudent.email || ''} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, email: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Телефон</Label>
                                    <Input 
                                      value={selectedStudent.phone || ''} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, phone: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Город</Label>
                                    <Input 
                                      value={selectedStudent.city || ''} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, city: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Страна</Label>
                                    <Input 
                                      value={selectedStudent.country || ''} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, country: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Дата рождения</Label>
                                    <Input 
                                      type="date"
                                      value={selectedStudent.birth_date || ''} 
                                      readOnly={!editMode}
                                      onChange={(e) => setSelectedStudent({...selectedStudent, birth_date: e.target.value})}
                                    />
                                  </div>
                                  <div className="space-y-2">
                                    <Label>Статус</Label>
                                    {editMode ? (
                                      <Select 
                                        value={selectedStudent.status} 
                                        onValueChange={(value) => setSelectedStudent({...selectedStudent, status: value})}
                                      >
                                        <SelectTrigger>
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="active">Активный</SelectItem>
                                          <SelectItem value="pending">Ожидание</SelectItem>
                                          <SelectItem value="completed">Завершено</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    ) : (
                                      <Input value={getStatusBadge(selectedStudent.status).label} readOnly />
                                    )}
                                  </div>
                                </div>
                                
                                <div className="space-y-2">
                                  <Label>Комментарий менеджера</Label>
                                  <Textarea 
                                    value={selectedStudent.comment || ''} 
                                    readOnly={!editMode}
                                    className="min-h-[100px]"
                                    onChange={(e) => setSelectedStudent({...selectedStudent, comment: e.target.value})}
                                  />
                                </div>

                                <Card>
                                  <CardHeader>
                                    <CardTitle className="text-base">Дополнительные услуги</CardTitle>
                                  </CardHeader>
                                  <CardContent className="space-y-3">
                                    <div className="flex items-center justify-between">
                                      <Label>Общежитие</Label>
                                      <Switch 
                                        checked={selectedStudent.dormitory_requests?.[0]?.enabled_for_student || false}
                                        onCheckedChange={(checked) => toggleService(selectedStudent.id, 'dormitory', checked)}
                                      />
                                    </div>
                                    <div className="flex items-center justify-between">
                                      <Label>Трансфер</Label>
                                      <Switch 
                                        checked={selectedStudent.transfer_requests?.[0]?.enabled_for_student || false}
                                        onCheckedChange={(checked) => toggleService(selectedStudent.id, 'transfer', checked)}
                                      />
                                    </div>
                                  </CardContent>
                                </Card>

                                <Card>
                                  <CardHeader>
                                    <CardTitle className="text-base flex items-center justify-between">
                                      <span>Документы студента</span>
                                      <Button 
                                        size="sm"
                                        onClick={() => setIsUploadDialogOpen(true)}
                                      >
                                        <Upload className="h-4 w-4 mr-2" />
                                        Загрузить
                                      </Button>
                                    </CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    {documentsLoading ? (
                                      <p className="text-sm text-muted-foreground">Загрузка...</p>
                                    ) : studentDocuments.length === 0 ? (
                                      <p className="text-sm text-muted-foreground">Нет документов</p>
                                    ) : (
                                      <div className="space-y-2">
                                        {studentDocuments.map((doc) => (
                                          <div 
                                            key={doc.id}
                                            className="flex items-center justify-between p-2 border rounded"
                                          >
                                            <div className="flex-1">
                                              <p className="text-sm font-medium">{doc.name}</p>
                                              <p className="text-xs text-muted-foreground">
                                                {new Date(doc.uploaded_at).toLocaleDateString('ru-RU')}
                                              </p>
                                            </div>
                                            <div className="flex gap-2">
                                              <Button 
                                                size="sm" 
                                                variant="ghost"
                                                onClick={() => downloadDocument(doc)}
                                              >
                                                <Download className="h-4 w-4" />
                                              </Button>
                                              <Button 
                                                size="sm" 
                                                variant="ghost"
                                                onClick={() => deleteDocument(doc.id, doc.s3_key)}
                                              >
                                                <Trash2 className="h-4 w-4 text-destructive" />
                                              </Button>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </CardContent>
                                </Card>

                                <div className="flex gap-2">
                                  {editMode ? (
                                    <>
                                      <Button onClick={handleSave}>Сохранить</Button>
                                      <Button variant="ghost" onClick={() => setEditMode(false)}>Отмена</Button>
                                    </>
                                  ) : (
                                    <>
                                      <Button onClick={() => setEditMode(true)}>Редактировать</Button>
                                      <Button 
                                        variant="outline"
                                        onClick={() => setIsApplicationDialogOpen(true)}
                                      >
                                        <University className="h-4 w-4 mr-2" />
                                        Создать заявку
                                      </Button>
                                      <Button 
                                        variant="ghost"
                                        onClick={() => navigate(`/admin/students/${selectedStudent.id}`)}
                                      >
                                        <ExternalLink className="h-4 w-4 mr-2" />
                                        Открыть ЛК
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}
                          </DialogContent>
                        </Dialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                  })
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
      
      {/* Document Upload Dialog */}
      {selectedStudent && (
        <DocumentUploadDialog
          open={isUploadDialogOpen}
          onOpenChange={setIsUploadDialogOpen}
          onUpload={async (file, type, name) => {
            await uploadDocument(file, type, name);
          }}
          uploading={uploading}
        />
      )}

      {/* Create Application Dialog */}
      {selectedStudent && (
        <Dialog open={isApplicationDialogOpen} onOpenChange={setIsApplicationDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Создать заявку для {selectedStudent.full_name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Университет *</Label>
                <Select 
                  value={newApplication.university_id} 
                  onValueChange={(v) => setNewApplication({...newApplication, university_id: v, program: ""})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите университет" />
                  </SelectTrigger>
                  <SelectContent>
                    {universities.map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              {newApplication.university_id && (
                <div className="space-y-2">
                  <Label>Программа *</Label>
                  <Select 
                    value={newApplication.program} 
                    onValueChange={(v) => setNewApplication({...newApplication, program: v})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Выберите программу" />
                    </SelectTrigger>
                    <SelectContent>
                      {universities
                        .find(u => u.id === newApplication.university_id)
                        ?.programs?.map((program: any) => (
                          <SelectItem key={program.name} value={program.name}>
                            {program.name}
                          </SelectItem>
                        )) || []}
                    </SelectContent>
                  </Select>
                </div>
              )}
              
              <div className="space-y-2">
                <Label>Приоритет</Label>
                <Select 
                  value={newApplication.priority} 
                  onValueChange={(v) => setNewApplication({...newApplication, priority: v})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="high">Высокий</SelectItem>
                    <SelectItem value="medium">Средний</SelectItem>
                    <SelectItem value="low">Низкий</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button 
                className="w-full" 
                onClick={handleCreateApplication}
                disabled={!newApplication.university_id || !newApplication.program}
              >
                Создать заявку
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </AdminLayout>
  );
}
