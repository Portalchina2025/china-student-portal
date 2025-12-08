# DataTable - Универсальный компонент таблицы

Переиспользуемый компонент таблицы с поиском, сортировкой, фильтрацией и скроллом.

## 🎯 Особенности

- ✅ **Generic типизация** - работает с любыми типами данных
- ✅ **Гибкая конфигурация колонок** - ширина, сортировка, кастомный рендер
- ✅ **Встроенный поиск** - с кастомной функцией фильтрации
- ✅ **Сортировка по колонкам** - с визуальными индикаторами
- ✅ **Кастомные фильтры** - добавляйте свои Select, Checkbox и т.д.
- ✅ **Виртуальный скролл** - фиксированная высота с overflow
- ✅ **Адаптивная ширина колонок** - CSS Grid с гибкими единицами
- ✅ **Кликабельные строки** - с hover эффектами
- ✅ **Статистика** - автоматический подсчет записей

## 📦 Установка

Компонент уже доступен:
```typescript
import { DataTable, Column } from "@shared/ui/data-table/DataTable";
```

## 🚀 Быстрый старт

### Шаг 1: Определите тип данных

```typescript
interface University {
  id: string;
  name_en: string;
  city?: string;
  description?: string;
}
```

### Шаг 2: Настройте колонки

```typescript
const columns: Column<University>[] = [
  {
    key: "name",
    label: "Название",
    width: "2fr",           // Гибкая ширина
    sortable: true,
    sortFn: (a, b) => a.name_en.localeCompare(b.name_en),
    render: (uni) => <div className="font-semibold">{uni.name_en}</div>,
  },
  {
    key: "city",
    label: "Город",
    width: "150px",         // Фиксированная ширина
    sortable: true,
    sortFn: (a, b) => (a.city || "").localeCompare(b.city || ""),
    render: (uni) => uni.city || "—",
  },
];
```

### Шаг 3: Определите функцию поиска

```typescript
const searchFn = (university: University, query: string) => {
  const lowerQuery = query.toLowerCase();
  return (
    university.name_en.toLowerCase().includes(lowerQuery) ||
    university.city?.toLowerCase().includes(lowerQuery) ||
    false
  );
};
```

### Шаг 4: Используйте компонент

```typescript
<DataTable<University>
  data={universities}
  columns={columns}
  searchFn={searchFn}
  searchPlaceholder="Поиск университетов..."
  onRowClick={(uni) => console.log(uni)}
  getRowKey={(uni) => uni.id}
/>
```

## 📚 API

### DataTableProps<T>

| Параметр | Тип | Обязательный | Описание |
|----------|-----|--------------|----------|
| `data` | `T[]` | ✅ | Массив данных для отображения |
| `columns` | `Column<T>[]` | ✅ | Конфигурация колонок |
| `searchFn` | `(item: T, query: string) => boolean` | ✅ | Функция фильтрации по поисковому запросу |
| `getRowKey` | `(item: T) => string` | ✅ | Функция получения уникального ключа строки |
| `onRowClick` | `(item: T) => void` | ❌ | Обработчик клика по строке |
| `searchPlaceholder` | `string` | ❌ | Placeholder для поля поиска (по умолчанию "Поиск...") |
| `emptyMessage` | `string` | ❌ | Сообщение когда нет данных |
| `emptyDescription` | `string` | ❌ | Описание под сообщением |
| `loading` | `boolean` | ❌ | Показать индикатор загрузки |
| `customFilters` | `ReactNode` | ❌ | Дополнительные фильтры рядом с поиском |
| `height` | `string` | ❌ | Высота таблицы (по умолчанию "calc(100vh - 180px)") |

### Column<T>

| Параметр | Тип | Обязательный | Описание |
|----------|-----|--------------|----------|
| `key` | `string` | ✅ | Уникальный ключ колонки |
| `label` | `string` | ✅ | Заголовок колонки |
| `width` | `string` | ✅ | Ширина для CSS Grid ("2fr", "150px", "auto") |
| `render` | `(item: T) => ReactNode` | ✅ | Функция рендера ячейки |
| `sortable` | `boolean` | ❌ | Можно ли сортировать (по умолчанию false) |
| `sortFn` | `(a: T, b: T) => number` | ❌ | Функция сравнения для сортировки |

## 💡 Примеры использования

### 1. Простая таблица без сортировки

```typescript
const columns: Column<User>[] = [
  {
    key: "name",
    label: "Имя",
    width: "1fr",
    render: (user) => user.name,
  },
  {
    key: "email",
    label: "Email",
    width: "1fr",
    render: (user) => user.email,
  },
];

<DataTable<User>
  data={users}
  columns={columns}
  searchFn={(user, query) => user.name.includes(query)}
  getRowKey={(user) => user.id}
/>
```

### 2. С кастомными фильтрами

```typescript
const customFilters = (
  <>
    <Select value={filterCity} onValueChange={setFilterCity}>
      <SelectTrigger className="w-[200px]">
        <SelectValue placeholder="Город" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Все</SelectItem>
        <SelectItem value="moscow">Москва</SelectItem>
        <SelectItem value="spb">СПб</SelectItem>
      </SelectContent>
    </Select>

    <Select value={filterStatus} onValueChange={setFilterStatus}>
      <SelectTrigger className="w-[200px]">
        <SelectValue placeholder="Статус" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Все</SelectItem>
        <SelectItem value="active">Активные</SelectItem>
        <SelectItem value="inactive">Неактивные</SelectItem>
      </SelectContent>
    </Select>
  </>
);

<DataTable<User>
  data={filteredUsers}  // Фильтруй данные до передачи в таблицу
  columns={columns}
  searchFn={searchFn}
  customFilters={customFilters}
  getRowKey={(user) => user.id}
/>
```

### 3. С кастомным рендером и иконками

```typescript
const columns: Column<Student>[] = [
  {
    key: "contacts",
    label: "Контакты",
    width: "2fr",
    render: (student) => (
      <div className="space-y-1">
        <div className="flex items-center text-xs">
          <Mail className="h-3 w-3 mr-1" />
          {student.email}
        </div>
        <div className="flex items-center text-xs">
          <Phone className="h-3 w-3 mr-1" />
          {student.phone}
        </div>
      </div>
    ),
  },
];
```

### 4. С прогресс-баром

```typescript
{
  key: "progress",
  label: "Прогресс",
  width: "1fr",
  sortable: true,
  sortFn: (a, b) => a.progress - b.progress,
  render: (student) => (
    <div className="flex items-center space-x-2">
      <div className="w-full bg-secondary rounded-full h-2">
        <div
          className="bg-accent h-2 rounded-full"
          style={{ width: `${student.progress}%` }}
        />
      </div>
      <span className="text-xs">{student.progress}%</span>
    </div>
  ),
}
```

### 5. С Badge

```typescript
{
  key: "status",
  label: "Статус",
  width: "120px",
  render: (application) => (
    <Badge variant={application.status === 'approved' ? 'default' : 'secondary'}>
      {application.status}
    </Badge>
  ),
}
```

## 🎨 Настройка ширин колонок

CSS Grid поддерживает разные единицы:

```typescript
// Гибкие пропорции (fr = fraction)
width: "1fr"      // 1 часть
width: "2fr"      // 2 части
width: "0.5fr"    // 0.5 части

// Фиксированные размеры
width: "150px"    // Фиксированная ширина
width: "10rem"    // В rem единицах
width: "auto"     // Автоматически по контенту

// Минимум-максимум
width: "minmax(100px, 1fr)"  // Минимум 100px, максимум 1fr
```

### Пример композиции:

```typescript
// Название - гибкое, Город - узкое, Описание - широкое
gridTemplateColumns: "2.5fr 0.6fr 2.5fr"
//                    ↑      ↑      ↑
//                    25%    6%     25%  (примерно)
```

## 🔍 Поиск и фильтрация

### Стратегия 1: Встроенный поиск (searchFn)

Используй для простого текстового поиска:

```typescript
const searchFn = (item: T, query: string) => {
  const lowerQuery = query.toLowerCase();
  return (
    item.field1.toLowerCase().includes(lowerQuery) ||
    item.field2?.toLowerCase().includes(lowerQuery) ||
    false
  );
};
```

### Стратегия 2: Предварительная фильтрация + кастомные фильтры

Фильтруй данные **до** передачи в DataTable:

```typescript
// Фильтрация вне компонента
const filteredData = data
  .filter((item) => filterCity === "all" || item.city === filterCity)
  .filter((item) => filterStatus === "all" || item.status === filterStatus);

// Передавай отфильтрованные данные
<DataTable
  data={filteredData}  // ← уже отфильтрованные
  ...
/>
```

## ⚡ Производительность

- Таблица оптимизирована для **сотен записей**
- Используй виртуализацию для **тысяч записей** (react-window)
- Сортировка работает на клиенте (для больших данных сортируй на сервере)

## 🎯 Полные примеры

Смотри готовые примеры:
- `src/components/examples/UniversitiesDataTableExample.tsx` - для университетов
- `src/components/examples/StudentsDataTableExample.tsx` - для студентов

## 🛠️ Кастомизация

### Изменить высоту таблицы

```typescript
<DataTable
  height="500px"  // или "calc(100vh - 200px)"
  ...
/>
```

### Убрать кликабельность

Просто не передавай `onRowClick`:

```typescript
<DataTable
  // onRowClick не указан - строки не кликабельные
  ...
/>
```

### Кастомный empty state

```typescript
<DataTable
  emptyMessage="Ничего не найдено!"
  emptyDescription="Попробуйте другие критерии поиска"
  ...
/>
```

## 📝 TypeScript

Компонент полностью типизирован:

```typescript
// Автоматическая типизация через generic
<DataTable<MyType>  // ← ваш тип
  data={myData}     // тип: MyType[]
  columns={cols}    // тип: Column<MyType>[]
  onRowClick={(item) => {
    // item автоматически типа MyType!
  }}
/>
```

## 🚨 Важные замечания

1. **getRowKey обязателен** - React требует уникальные ключи
2. **sortFn требуется для sortable** - иначе сортировка не работает
3. **Фильтруй данные снаружи** - для сложных фильтров
4. **Grid ширины должны суммироваться** - используй fr единицы для гибкости

## 📄 Лицензия

MIT
