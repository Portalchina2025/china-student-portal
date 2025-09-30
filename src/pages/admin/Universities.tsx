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
import { Plus, Search, Edit, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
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
  name: string;
  name_en?: string | null;
  name_cn?: string | null;
  description?: string | null;
  city?: string | null;
  programs?: any;
  dormitory_types?: any;
}

export default function Universities() {
  const [searchQuery, setSearchQuery] = useState("");
  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUniversity, setEditingUniversity] = useState<University | null>(null);
  const [sortBy, setSortBy] = useState<"name" | "city">("name");
  const [filterCity, setFilterCity] = useState<string>("all");
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    name_en: "",
    name_cn: "",
    description: "",
    city: "",
    dormitory_types: [] as string[],
  });

  useEffect(() => {
    fetchUniversities();
  }, []);

  const fetchUniversities = async () => {
    try {
      const { data, error } = await supabase
        .from("universities")
        .select("*")
        .order("name");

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
            name: formData.name,
            name_en: formData.name_en,
            name_cn: formData.name_cn,
            description: formData.description,
            city: formData.city,
            dormitory_types: formData.dormitory_types,
          })
          .eq("id", editingUniversity.id);

        if (error) throw error;
        toast({ title: "Университет обновлен" });
      } else {
        const { error } = await supabase.from("universities").insert({
          name: formData.name,
          name_en: formData.name_en,
          name_cn: formData.name_cn,
          description: formData.description,
          city: formData.city,
          dormitory_types: formData.dormitory_types,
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
      name: university.name,
      name_en: university.name_en || "",
      name_cn: university.name_cn || "",
      description: university.description || "",
      city: university.city || "",
      dormitory_types: Array.isArray(university.dormitory_types) ? university.dormitory_types : [],
    });
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      name: "",
      name_en: "",
      name_cn: "",
      description: "",
      city: "",
      dormitory_types: [],
    });
    setEditingUniversity(null);
  };

  const toggleDormitoryType = (type: string) => {
    setFormData((prev) => ({
      ...prev,
      dormitory_types: prev.dormitory_types.includes(type)
        ? prev.dormitory_types.filter((t) => t !== type)
        : [...prev.dormitory_types, type],
    }));
  };

  // Get unique cities for filter
  const cities = Array.from(new Set(universities.map(u => u.city).filter(Boolean) as string[]));

  // Filter and sort
  const filteredUniversities = universities
    .filter((u) => {
      const matchesSearch = 
        u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.name_en?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.name_cn?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.city?.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesCity = filterCity === "all" || u.city === filterCity;
      
      return matchesSearch && matchesCity;
    })
    .sort((a, b) => {
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      } else {
        return (a.city || "").localeCompare(b.city || "");
      }
    });

  return (
    <AdminLayout currentPage="universities">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Университеты</h1>
            <p className="text-muted-foreground">
              Управление базой университетов ({universities.length})
            </p>
          </div>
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
                  <Label>Название (RU)</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Пекинский университет"
                  />
                </div>
                <div>
                  <Label>Название (EN)</Label>
                  <Input
                    value={formData.name_en}
                    onChange={(e) => setFormData({ ...formData, name_en: e.target.value })}
                    placeholder="Peking University"
                  />
                </div>
                <div>
                  <Label>Название (CN)</Label>
                  <Input
                    value={formData.name_cn}
                    onChange={(e) => setFormData({ ...formData, name_cn: e.target.value })}
                    placeholder="北京大学"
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
                  <Label>Описание</Label>
                  <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Описание университета"
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Типы комнат в общежитии</Label>
                  {["2-местное", "3-местное", "4-местное"].map((type) => (
                    <div key={type} className="flex items-center space-x-2">
                      <Checkbox
                        id={type}
                        checked={formData.dormitory_types.includes(type)}
                        onCheckedChange={() => toggleDormitoryType(type)}
                      />
                      <label htmlFor={type} className="text-sm">
                        {type}
                      </label>
                    </div>
                  ))}
                </div>
                <Button className="w-full" onClick={handleSubmit}>
                  {editingUniversity ? "Сохранить изменения" : "Создать университет"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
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
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as "name" | "city")}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Сортировка" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">По названию</SelectItem>
              <SelectItem value="city">По городу</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div>Загрузка...</div>
        ) : (
          <div className="grid gap-4">
            {filteredUniversities.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center text-muted-foreground">
                  Университеты не найдены
                </CardContent>
              </Card>
            ) : (
              filteredUniversities.map((university) => (
                <Card key={university.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle>{university.name}</CardTitle>
                        <p className="text-sm text-muted-foreground mt-1">
                          {university.city}
                          {university.name_en && ` • ${university.name_en}`}
                        </p>
                      </div>
                      <div className="flex space-x-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEditDialog(university)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(university.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {university.description && (
                      <p className="text-sm text-muted-foreground mb-3">
                        {university.description}
                      </p>
                    )}
                    {Array.isArray(university.dormitory_types) && university.dormitory_types.length > 0 && (
                      <div className="flex items-center space-x-4 text-sm">
                        <span className="text-muted-foreground">Общежитие:</span>
                        <span>{university.dormitory_types.join(", ")}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
