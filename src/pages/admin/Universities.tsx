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
import { Plus, Search, Trash2, Upload, ChevronUp, ChevronDown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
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
        toast({ title: "Университет обновлен" });
      } else {
        // Generate next university_id
        const maxId = universities
          .filter(u => u.university_id && !isNaN(parseInt(u.university_id)))
          .map(u => parseInt(u.university_id || "0"))
          .reduce((max, current) => Math.max(max, current), 0);

        const newUniversityId = (maxId + 1).toString();

        const { error } = await supabase.from("universities").insert({
          university_id: newUniversityId,
          name_en: formData.name_en,
          city: formData.city || null,
          university_description: formData.university_description || null,
          dormitory_description: formData.dormitory_description || null,
          rooms: formData.rooms || null,
          room_options: formData.room_options || null,
        });

        if (error) throw error;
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
      const { error } = await supabase.from("universities").delete().eq("id", id);

      if (error) throw error;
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
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Университеты</h1>
              <p className="text-muted-foreground">
                Управление базой университетов ({universities.length})
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/admin/universities/import')}>
                <Upload className="h-4 w-4 mr-2" />
                Массовый импорт
              </Button>
              <Dialog open={isDialogOpen} onOpenChange={(open) => {
                setIsDialogOpen(open);
                if (!open) resetForm();
              }}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Добавить университет
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>
                      {editingUniversity ? "Редактировать университет" : "Новый университет"}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 max-h-[60vh] overflow-y-auto">
                    <div>
                      <Label>Название (EN) *</Label>
                      <Input
                        value={formData.name_en}
                        onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                        placeholder="Beijing Language and Culture University"
                      />
                    </div>
                    <div>
                      <Label>Город</Label>
                      <Input
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        placeholder="Пекин"
                      />
                    </div>
                    <div>
                      <Label>О вузе / преимущества</Label>
                      <Textarea
                        value={formData.university_description}
                        onChange={(e) => setFormData({ ...formData, university_description: e.target.value })}
                        placeholder="Описание университета"
                        rows={3}
                      />
                    </div>
                    <div>
                      <Label>Общежитие для иностранных студентов</Label>
                      <Textarea
                        value={formData.dormitory_description}
                        onChange={(e) => setFormData({ ...formData, dormitory_description: e.target.value })}
                        placeholder="Описание общежития"
                        rows={2}
                      />
                    </div>
                    <div>
                      <Label>Типы комнат / варианты</Label>
                      <Input
                        value={formData.rooms}
                        onChange={(e) => setFormData({ ...formData, rooms: e.target.value })}
                        placeholder="Одноместные и двухместные комнаты"
                      />
                    </div>
                    <div>
                      <Label>Опции комнат</Label>
                      <Input
                        value={formData.room_options}
                        onChange={(e) => setFormData({ ...formData, room_options: e.target.value })}
                        placeholder="С ванной"
                      />
                    </div>
                    <div className="flex gap-2 pt-4">
                      {editingUniversity && (
                        <Button
                          variant="destructive"
                          onClick={() => {
                            if (confirm("Удалить университет?")) {
                              handleDelete(editingUniversity.id);
                              setIsDialogOpen(false);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4 mr-2" />
                          Удалить
                        </Button>
                      )}
                      <Button className="flex-1" onClick={handleSubmit}>
                        {editingUniversity ? "Сохранить изменения" : "Создать университет"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Поиск университетов..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={filterCity} onValueChange={setFilterCity}>
            <SelectTrigger className="w-[200px]">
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
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as "name_en" | "city")}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Сортировка" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name_en">По названию</SelectItem>
              <SelectItem value="city">По городу</SelectItem>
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
              <div className="grid gap-4 px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b bg-background" style={{gridTemplateColumns: "2fr 1fr 1.5fr 1.5fr", flexShrink: 0}}>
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
                        className="grid gap-4 p-4 items-center"
                        style={{gridTemplateColumns: "2fr 1fr 1.5fr 1.5fr"}}
                      >
                        {/* Название */}
                        <div className="min-w-0">
                          <p className="font-semibold text-sm leading-tight truncate" title={university.name_en}>
                            {university.name_en}
                          </p>
                          {university.university_id && (
                            <p className="text-xs text-muted-foreground mt-1">ID: {university.university_id}</p>
                          )}
                        </div>

                        {/* Город */}
                        <div className="text-sm text-muted-foreground">
                          {university.city ? (
                            <span className="bg-secondary px-2 py-1 rounded text-xs font-medium">{university.city}</span>
                          ) : (
                            <span className="text-muted-foreground/50">—</span>
                          )}
                        </div>

                        {/* О вузе */}
                        <div className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {university.university_description || (
                            <span className="text-muted-foreground/50">Нет описания</span>
                          )}
                        </div>

                        {/* Общежитие */}
                        <div className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                          {university.dormitory_description || (
                            <span className="text-muted-foreground/50">Нет информации</span>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>

            {/* Footer info */}
            {filteredUniversities.length > 0 && (
              <div className="text-xs text-muted-foreground text-center py-2 border-t bg-background" style={{flexShrink: 0}}>
                Показано {filteredUniversities.length} из {universities.length} университетов
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
