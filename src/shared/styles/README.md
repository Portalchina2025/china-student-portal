# Эталонные стили для диалогов редактирования

## 📋 Обзор

Этот шаблон стилей создан на основе диалога **"Профиль абитуриента"** (`src/pages/admin/Students.tsx`) и содержит все необходимые стили для создания единообразных диалогов редактирования во всем приложении.

## 📁 Файлы

- **`editDialogStyles.ts`** - Константы со всеми эталонными CSS классами
- **`../components/EditDialogExample.tsx`** - Полный пример компонента с использованием стилей
- **`README.md`** (этот файл) - Документация и инструкции

## 🎨 Основные принципы

### 1. Цвета полей ввода
- ✅ **Серый фон**: `bg-muted/50` - для всех Input и Textarea
- ✅ **Единообразие**: Все поля редактирования имеют одинаковый цвет

### 2. Структура диалога
```
Dialog
├── DialogHeader (заголовок)
├── ScrollableArea (прокручиваемый контент)
│   ├── Card 1 (секция с полями)
│   ├── Card 2 (другая секция)
│   └── Card N (дополнительные секции)
└── ActionButtons (кнопки Сохранить/Удалить)
```

### 3. Карточки (Cards)
- Используйте `Card` для группировки связанных полей
- `CardTitle` с иконкой для заголовков секций
- Двухколоночная сетка для desktop (`gridTwoColumns`)

### 4. Кнопки
- **Основная кнопка**: `bg-primary` - синяя, растянутая на всю ширину
- **Кнопка удаления**: `variant-destructive` - красная, маленькая с иконкой

## 🚀 Быстрый старт

### Шаг 1: Импортируйте стили

```typescript
import { EDIT_DIALOG_STYLES } from "@shared/styles/editDialogStyles";
```

### Шаг 2: Используйте в компонентах

#### Простое поле ввода
```tsx
<div className={EDIT_DIALOG_STYLES.fieldWrapper}>
  <Label className={EDIT_DIALOG_STYLES.label}>Название</Label>
  <Input
    value={data.name}
    onChange={handleChange}
    className={EDIT_DIALOG_STYLES.input}
  />
</div>
```

#### Поле с иконкой
```tsx
<div className={EDIT_DIALOG_STYLES.fieldWrapper}>
  <Label className={EDIT_DIALOG_STYLES.label}>Email</Label>
  <div className={EDIT_DIALOG_STYLES.iconContainer}>
    <Mail className={EDIT_DIALOG_STYLES.inputIcon} />
    <Input
      value={data.email}
      onChange={handleChange}
      className={EDIT_DIALOG_STYLES.inputWithIcon}
    />
  </div>
</div>
```

#### Переключатель (Switch)
```tsx
<div className={EDIT_DIALOG_STYLES.toggleContainer}>
  <span className={EDIT_DIALOG_STYLES.toggleLabel}>Активно</span>
  <label className={EDIT_DIALOG_STYLES.toggleSwitch}>
    <input
      type="checkbox"
      checked={data.active}
      onChange={handleToggle}
      className={EDIT_DIALOG_STYLES.toggleInput}
    />
    <div className={EDIT_DIALOG_STYLES.toggleVisual}></div>
  </label>
</div>
```

## 📝 Полный пример

Смотрите **`src/components/EditDialogExample.tsx`** - это полностью рабочий пример диалога редактирования с:
- ✅ Всеми типами полей (Input, Textarea, Date, Checkbox)
- ✅ Карточками с заголовками и иконками
- ✅ Двухколоночным layout
- ✅ Прогресс-баром
- ✅ Кнопками действий
- ✅ Проверкой несохраненных изменений

## 🎯 Как создать новый диалог

### 1. Скопируйте пример
```bash
cp src/components/EditDialogExample.tsx src/components/EditYourEntityDialog.tsx
```

### 2. Замените типы данных
```typescript
// Было
interface ExampleData { ... }

// Стало
interface YourEntityData { ... }
```

### 3. Обновите поля в форме
Замените поля на нужные вам, используя примеры из `EditDialogExample.tsx`

### 4. Измените заголовки
```typescript
<DialogTitle>Редактирование вашей сущности</DialogTitle>
```

### 5. Настройте карточки
Удалите ненужные карточки или добавьте новые, следуя структуре

## 📦 Доступные стили

### Контейнеры
- `dialogContent` - контейнер диалога
- `scrollableArea` - прокручиваемая область
- `card` - обычная карточка
- `cardAccentBorder` - карточка с акцентной границей

### Поля формы
- `input` - обычное поле ввода (с серым фоном)
- `inputWithIcon` - поле ввода с иконкой слева
- `textarea` - текстовая область
- `label` - метка поля
- `fieldWrapper` - обертка для поля

### Layout
- `gridTwoColumns` - двухколоночная сетка
- `gridTwoFields` - два поля в ряд
- `verticalStack` - вертикальный стек

### Переключатели
- `toggleContainer` - контейнер переключателя
- `toggleSwitch` - сам переключатель
- `toggleVisual` - визуальная часть

### Кнопки
- `primaryButton` - основная кнопка (Сохранить)
- `deleteButton` - кнопка удаления
- `actionButtons` - контейнер кнопок

### Прогресс
- `progressContainer` - контейнер прогресс-бара
- `progressBg` - фон прогресса
- `progressFill` - заполненная часть

### И многое другое...
Смотрите полный список в `editDialogStyles.ts`

## ⚠️ Важные правила

1. **НЕ ИЗМЕНЯЙТЕ** эталонные стили без согласования - они должны быть едиными для всего приложения

2. **ВСЕГДА используйте** `bg-muted/50` для полей ввода в диалогах редактирования

3. **СЛЕДУЙТЕ структуре** из примера для единообразия UX

4. **ЕСЛИ нужны специфические стили** для конкретного диалога - добавьте их локально, но старайтесь максимально использовать эталонные

## 🔍 Референс

**Эталонный диалог**: `src/pages/admin/Students.tsx` (строки 468-973)

Если нужно добавить новый стиль в эталон:
1. Найдите его в эталонном диалоге
2. Добавьте в `EDIT_DIALOG_STYLES` в `editDialogStyles.ts`
3. Добавьте пример использования в комментариях
4. Обновите `EditDialogExample.tsx` если нужно

## 💡 Советы

- Используйте `Card` для логической группировки полей
- Добавляйте иконки к заголовкам карточек для лучшей визуализации
- Используйте двухколоночный layout на desktop для оптимизации пространства
- Всегда проверяйте наличие несохраненных изменений перед закрытием диалога
- Добавляйте disabled к кнопке "Сохранить" когда нет изменений

## 📞 Вопросы?

Если возникли вопросы или нужна помощь:
1. Посмотрите `EditDialogExample.tsx` - там есть примеры всех случаев
2. Изучите `editDialogStyles.ts` - там есть комментарии к каждому стилю
3. Проверьте эталонный диалог в `Students.tsx`
