import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Search, Trash2, Upload, ChevronUp, ChevronDown, University as UniversityIcon, FileText, Building2 } from "lucide-react";
import { EDIT_DIALOG_STYLES } from "@/styles/editDialogStyles";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { logAdminActivity } from "@/lib/activityLog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface University {
  id: string;
  university_id?: string | null;
  name_en: string;
  city?: string | null;
  university_description?: string | null;
  dormitory_description?: string | null;
  rooms?: string | null;
  room_options?: string | null;
}

export default function Universities() {
  const [searchQuery, setSearchQuery] = useState("");
  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUniversity, setEditingUniversity] = useState<University | null>(null);
  const [sortBy, setSortBy] = useState<"name_en" | "city" | "university_description" | "dormitory_description">("name_en");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [filterCity, setFilterCity] = useState<string>("all");
  const { toast } = useToast();
  const navigate = useNavigate();

  // Form state
  const [formData, setFormData] = useState({
    name_en: "",
    city: "",
    university_description: "",
    dormitory_description: "",
    rooms: "",
    room_options: "",
  });

  useEffect(() => {
    fetchUniversities();
  }, []);

  const fetchUniversities = async () => {
    try {
      const { data, error } = await supabase
        .from("universities")
        .select("*")
        .order("name_en");

      if (error) throw error;
      setUniversities(data || []);
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      if (editingUniversity) {
        const { error } = await supabase
          .from("universities")
          .update({
            name_en: formData.name_en,
            city: formData.city || null,
            university_description: formData.university_description || null,
            dormitory_description: formData.dormitory_description || null,
            rooms: formData.rooms || null,
            room_options: formData.room_options || null,
          })
          .eq("id", editingUniversity.id);

        if (error) throw error;

        // Log edit activity
        await logAdminActivity({
          actionType: 'edit',
          entityType: 'university',
          entityId: editingUniversity.id,
          entityName: formData.name_en,
          details: { city: formData.city },
        });

        toast({ title: "Университет обновлен" });
      } else {
        // Generate next university_id
        const maxId = universities
          .filter(u => u.university_id && !isNaN(parseInt(u.university_id)))
          .map(u => parseInt(u.university_id || "0"))
          .reduce((max, current) => Math.max(max, current), 0);

        const newUniversityId = (maxId + 1).toString();

        const { data, error } = await supabase.from("universities").insert({
          university_id: newUniversityId,
          name_en: formData.name_en,
          city: formData.city || null,
          university_description: formData.university_description || null,
          dormitory_description: formData.dormitory_description || null,
          rooms: formData.rooms || null,
          room_options: formData.room_options || null,
        }).select().single();

        if (error) throw error;

        // Log create activity
        if (data) {
          await logAdminActivity({
            actionType: 'create',
            entityType: 'university',
            entityId: data.id,
            entityName: formData.name_en,
            details: { city: formData.city, university_id: newUniversityId },
          });
        }

        toast({ title: "Университет создан" });
      }

      setIsDialogOpen(false);
      resetForm();
      fetchUniversities();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить университет?")) return;

    try {
      // Get university name before deletion
      const university = universities.find(u => u.id === id);
      const universityName = university?.name_en || 'Неизвестный университет';

      const { error } = await supabase.from("universities").delete().eq("id", id);

      if (error) throw error;

      // Log deletion
      await logAdminActivity({
        actionType: 'delete',
        entityType: 'university',
        entityId: id,
        entityName: universityName,
      });

      toast({ title: "Университет удален" });
      fetchUniversities();
    } catch (error: any) {
      toast({
        title: "Ошибка",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const openEditDialog = (university: University) => {
    setEditingUniversity(university);
    setFormData({
      name_en: university.name_en || "",
      city: university.city || "",
      university_description: university.university_description || "",
      dormitory_description: university.dormitory_description || "",
      rooms: university.rooms || "",
      room_options: university.room_options || "",
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name_en: "",
      city: "",
      university_description: "",
      dormitory_description: "",
      rooms: "",
      room_options: "",
    });
    setEditingUniversity(null);
  };

  // Get unique cities for filter
  const cities = Array.from(new Set(universities.map(u => u.city).filter(Boolean) as string[]));

  // Filter and sort
  const filteredUniversities = universities
    .filter((u) => {
      const matchesSearch =
        u.name_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.city?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCity = filterCity === "all" || u.city === filterCity;

      return matchesSearch && matchesCity;
    })
    .sort((a, b) => {
      let compareResult = 0;
      if (sortBy === "name_en") {
        compareResult = a.name_en.localeCompare(b.name_en);
      } else if (sortBy === "city") {
        compareResult = (a.city || "").localeCompare(b.city || "");
      } else if (sortBy === "university_description") {
        compareResult = (a.university_description || "").localeCompare(b.university_description || "");
      } else if (sortBy === "dormitory_description") {
        compareResult = (a.dormitory_description || "").localeCompare(b.dormitory_description || "");
      }
      return sortOrder === "asc" ? compareResult : -compareResult;
    });

  const handleSortClick = (field: "name_en" | "city" | "university_description" | "dormitory_description") => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  return (
    <AdminLayout currentPage="universities">
      <div className="flex flex-col gap-6">
        {/* Header section */}
        <div className="space-y-6">
          <div className="flex gap-4">
            <Button variant="outline" onClick={() => navigate('/admin/universities/import')} className="bg-white">
              <Upload className="h-4 w-4 mr-2" />
              Массовый импорт
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) resetForm();
            }}>
              <DialogTrigger asChild>
                <Button className="bg-primary hover:bg-primary/90 text-white">
                  <Plus className="h-4 w-4 mr-2" />
                  Добавить университет
                </Button>
              </DialogTrigger>
              <DialogContent className={EDIT_DIALOG_STYLES.dialogContent}>
                <DialogHeader>
                  <DialogTitle>
                    {editingUniversity ? "Редактировать университет" : "Новый университет"}
                  </DialogTitle>
                </DialogHeader>

                {/* Прокручиваемая область с карточками */}
                <div className={EDIT_DIALOG_STYLES.scrollableArea}>

                  {/* КАРТОЧКА 1: Основная информация */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <UniversityIcon className={EDIT_DIALOG_STYLES.icon} />
                        <span>Основная информация</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                        {/* Название (EN) */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Название (EN) *</Label>
                          <Input
                            value={formData.name_en}
                            onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                            placeholder="Beijing Language and Culture University"
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>

                        {/* Город */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Город</Label>
                          <Input
                            value={formData.city}
                            onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                            placeholder="Пекин"
                            className={EDIT_DIALOG_STYLES.input}
                          />
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* КАРТОЧКА 2: Описание университета */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <FileText className={EDIT_DIALOG_STYLES.icon} />
                        <span>Описание университета</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                        <Label className={EDIT_DIALOG_STYLES.label}>О вузе / преимущества</Label>
                        <textarea
                          value={formData.university_description}
                          onChange={(e) => setFormData({ ...formData, university_description: e.target.value })}
                          placeholder="Описание университета, его преимущества и особенности..."
                          className={EDIT_DIALOG_STYLES.textarea}
                        />
                      </div>
                    </CardContent>
                  </Card>

                  {/* КАРТОЧКА 3: Информация об общежитии */}
                  <Card className={EDIT_DIALOG_STYLES.card}>
                    <CardHeader className={EDIT_DIALOG_STYLES.cardHeader}>
                      <CardTitle className={EDIT_DIALOG_STYLES.cardTitleIcon}>
                        <Building2 className={EDIT_DIALOG_STYLES.icon} />
                        <span>Информация об общежитии</span>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={EDIT_DIALOG_STYLES.verticalStack}>
                        {/* Описание общежития */}
                        <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                          <Label className={EDIT_DIALOG_STYLES.label}>Общежитие для иностранных студентов</Label>
                          <textarea
                            value={formData.dormitory_description}
                            onChange={(e) => setFormData({ ...formData, dormitory_description: e.target.value })}
                            placeholder="Описание общежития для иностранных студентов..."
                            className={EDIT_DIALOG_STYLES.textarea}
                          />
                        </div>

                        {/* Типы комнат и опции в одной строке */}
                        <div className={EDIT_DIALOG_STYLES.gridTwoColumns}>
                          {/* Типы комнат */}
                          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                            <Label className={EDIT_DIALOG_STYLES.label}>Типы комнат / варианты</Label>
                            <Input
                              value={formData.rooms}
                              onChange={(e) => setFormData({ ...formData, rooms: e.target.value })}
                              placeholder="Одноместные и двухместные"
                              className={EDIT_DIALOG_STYLES.input}
                            />
                          </div>

                          {/* Опции комнат */}
                          <div className={EDIT_DIALOG_STYLES.fieldWrapper}>
                            <Label className={EDIT_DIALOG_STYLES.label}>Опции комнат</Label>
                            <Input
                              value={formData.room_options}
                              onChange={(e) => setFormData({ ...formData, room_options: e.target.value })}
                              placeholder="С ванной"
                              className={EDIT_DIALOG_STYLES.input}
                            />
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Кнопки действий */}
                <div className={EDIT_DIALOG_STYLES.actionButtons}>
                  <Button className={EDIT_DIALOG_STYLES.primaryButton} onClick={handleSubmit}>
                    {editingUniversity ? "Сохранить изменения" : "Создать университет"}
                  </Button>
                  {editingUniversity && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => {
                        if (confirm("Удалить университет?")) {
                          handleDelete(editingUniversity.id);
                          setIsDialogOpen(false);
                        }
                      }}
                      title="Удалить университет"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </DialogContent>
            </Dialog>
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Поиск по названию или городу..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-white"
              />
            </div>
            <Select value={filterCity} onValueChange={setFilterCity}>
              <SelectTrigger className="w-[200px] bg-white">
                <SelectValue placeholder="Город" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Все города</SelectItem>
                {cities.map((city) => (
                  <SelectItem key={city} value={city!}>
                    {city}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* List section */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-muted-foreground">Загрузка университетов...</div>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden flex flex-col" style={{height: "calc(100vh - 240px)", gap: 0}}>
            {/* Header */}
            {filteredUniversities.length > 0 && (
              <div className="grid gap-4 px-4 py-2 text-xs font-bold text-foreground uppercase tracking-wider border-b bg-background" style={{gridTemplateColumns: "2.5fr 0.6fr 2.5fr 2.5fr", flexShrink: 0}}>
                <button
                  onClick={() => handleSortClick("name_en")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Название
                  <div className="w-3 h-3">
                    {sortBy === "name_en" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("city")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Город
                  <div className="w-3 h-3">
                    {sortBy === "city" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("university_description")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  О вузе
                  <div className="w-3 h-3">
                    {sortBy === "university_description" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
                <button
                  onClick={() => handleSortClick("dormitory_description")}
                  className="flex items-center gap-1 hover:text-foreground transition-colors cursor-pointer text-left"
                >
                  Общежитие
                  <div className="w-3 h-3">
                    {sortBy === "dormitory_description" ? (
                      sortOrder === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
                    ) : (
                      <ChevronUp className="h-3 w-3 opacity-30" />
                    )}
                  </div>
                </button>
              </div>
            )}

            {/* List Container */}
            <div className="flex-1 overflow-y-auto">
              {filteredUniversities.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center py-12">
                    <div className="text-lg font-medium mb-2">Университеты не найдены</div>
                    <p className="text-sm text-muted-foreground">Попробуйте изменить фильтры или добавьте новый университет</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 p-2">
                  {filteredUniversities.map((university) => (
                    <Card
                      key={university.id}
                      className="p-0 hover:shadow-md transition-all duration-200 hover:border-primary/20 cursor-pointer"
                      onClick={() => openEditDialog(university)}
                    >
                      <div
                        className="grid gap-4 p-4 items-start"
                        style={{gridTemplateColumns: "2.5fr 0.6fr 2.5fr 2.5fr"}}
                      >
                        {/* Название */}
                        <div className="min-w-0 pt-1">
                          <p className="font-semibold text-sm leading-tight truncate" title={university.name_en}>
                            {university.name_en}
                          </p>
                          {university.university_id && (
                            <p className="text-xs text-muted-foreground mt-1">ID: {university.university_id}</p>
                          )}
                        </div>

                        {/* Город */}
                        <div className="pt-1">
                          {university.city ? (
                            <span className="bg-secondary px-2 py-1 rounded text-xs font-medium whitespace-nowrap">{university.city}</span>
                          ) : (
                            <span className="text-muted-foreground/50 text-xs">—</span>
                          )}
                        </div>

                        {/* О вузе */}
                        <div className="text-sm text-foreground line-clamp-3 leading-snug">
                          {university.university_description || (
                            <span className="text-muted-foreground/50 text-xs">Нет описания</span>
                          )}
                        </div>

                        {/* Общежитие */}
                        <div className="text-sm text-foreground line-clamp-3 leading-snug">
                          {university.dormitory_description || (
                            <span className="text-muted-foreground/50 text-xs">Нет информации</span>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Footer info - always at bottom */}
            <div className="text-xs text-muted-foreground text-center py-2 border-t bg-background" style={{flexShrink: 0}}>
              Показано {filteredUniversities.length} из {universities.length} университетов
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
