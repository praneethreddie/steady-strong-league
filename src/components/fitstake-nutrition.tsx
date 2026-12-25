import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  MessageSquareText,
  Minus,
  Plus,
  Search,
  Target,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import {
  Panel,
  Pill,
  SectionTitle,
  FieldSelect,
  Meter,
  PageHeading,
  LoadingCards,
} from "./fitstake-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { today } from "@/lib/fitness";
import { useServerFn } from "@tanstack/react-start";
import { extractFoods, getAiStatus } from "@/lib/sarvam.functions";

const meals = ["Breakfast", "Lunch", "Dinner", "Snacks"] as const;
const metrics = ["protein", "calories", "carbs", "fat"] as const;
type Metric = (typeof metrics)[number];
const metricName: Record<Metric, string> = {
  protein: "Protein",
  calories: "Calories",
  carbs: "Carbs",
  fat: "Fat",
};
const unit = (metric: Metric) => (metric === "calories" ? "kcal" : "g");

const shift = (date: string, days: number) => {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const formatDay = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });

export function NutritionPage() {
  const statusFn = useServerFn(getAiStatus);
  const ai = useQuery({ queryKey: ["ai-status"], queryFn: () => statusFn() });
  const ws = useFitStake();
  const [date, setDate] = useState(today());
  const [view, setView] = useState<"day" | "week">("day");
  const [metric, setMetric] = useState<Metric>("protein");
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<string | undefined>();
  const [query, setQuery] = useState("");
  const [food, setFood] = useState("");
  const [servings, setServings] = useState(1);
  const [meal, setMeal] = useState<(typeof meals)[number]>("Breakfast");
  const [goalOpen, setGoalOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiText, setAiText] = useState("");
  const [consent, setConsent] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState<{ food_id: string; servings: number; meal: string }[]>(
    [],
  );
  const extract = useServerFn(extractFoods);
  const totalsFor = (day: string) =>
    (ws.data?.logs.filter((l) => l.log_date === day) ?? []).reduce(
      (a, l) => ({
        protein: a.protein + Number(l.food_items?.protein ?? 0) * l.servings,
        carbs: a.carbs + Number(l.food_items?.carbs ?? 0) * l.servings,
        fat: a.fat + Number(l.food_items?.fat ?? 0) * l.servings,
        calories: a.calories + Number(l.food_items?.calories ?? 0) * l.servings,
      }),
      { protein: 0, carbs: 0, fat: 0, calories: 0 },
    );
  const logs = ws.data?.logs.filter((l) => l.log_date === date) ?? [];
  const foods = ws.publicData.foods;
  const selected = foods.find((f) => f.id === food);
  const totals = totalsFor(date);
  const goals = ws.data?.goals.enabled ? ws.data.goals : null;
  const [goalForm, setGoalForm] = useState({
    enabled: ws.data?.goals.enabled ?? false,
    protein: ws.data?.goals.protein ?? 100,
    carbs: ws.data?.goals.carbs ?? 250,
    fat: ws.data?.goals.fat ?? 70,
    calories: ws.data?.goals.calories ?? 2200,
  });
  const openGoals = () => {
    if (!ws.requireAccount()) return;
    setGoalForm({
      enabled: ws.data?.goals.enabled ?? false,
      protein: ws.data?.goals.protein ?? 100,
      carbs: ws.data?.goals.carbs ?? 250,
      fat: ws.data?.goals.fat ?? 70,
      calories: ws.data?.goals.calories ?? 2200,
    });
    setGoalOpen(true);
  };
  const openLog = (category?: (typeof meals)[number]) => {
    if (!ws.requireAccount()) return;
    if (category) setMeal(category);
    else {
      setFood("");
      setServings(1);
    }
    setQuery("");
    setEdit(undefined);
    setOpen(true);
  };
  if (ws.user && !ws.data)
    return ws.loadFailed ? null : <LoadingCards label="Loading your meals" />;

  const monday = shift(date, -((new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => shift(monday, i));
  const weekTotals = week.map((d) => totalsFor(d)[metric]);
  const metricGoal = goals?.[metric] ?? 0;
  const chartMax = Math.max(1, metricGoal, ...weekTotals);
  const results = foods.filter((f) => f.name.toLowerCase().includes(query.toLowerCase()));
  const guest = !ws.user;
  const shown = (value: number) => (guest ? "—" : Math.round(value));
  return (
    <div className="page-stack">
      <PageHeading
        title="Nutrition"
        sub="Fuel, not restriction. Goals are your choice."
        action={
          <Button onClick={() => openLog()}>
            <Plus size={16} />
            Log a meal
          </Button>
        }
      />
      <div className="segmented" role="group" aria-label="Nutrition view">
        {(["day", "week"] as const).map((v) => (
          <button type="button" key={v} aria-pressed={view === v} onClick={() => setView(v)}>
            {v === "day" ? "Day" : "Week"}
          </button>
        ))}
      </div>
      <div className="date-bar">
        <Button
          variant="outline"
          size="icon"
          aria-label={view === "day" ? "Previous day" : "Previous week"}
          onClick={() => setDate(shift(date, view === "day" ? -1 : -7))}
        >
          <ChevronLeft size={18} />
        </Button>
        <Input
          aria-label="Nutrition date"
          type="date"
          value={date}
          onChange={(e) => {
            if (e.target.value) setDate(e.target.value);
          }}
        />
        <Button
          variant="outline"
          size="icon"
          aria-label={view === "day" ? "Next day" : "Next week"}
          onClick={() => setDate(shift(date, view === "day" ? 1 : 7))}
        >
          <ChevronRight size={18} />
        </Button>
      </div>

      {view === "day" && (
        <div className="day-strip" role="group" aria-label="Days this week">
          {week.map((d) => (
            <button
              type="button"
              key={d}
              aria-pressed={d === date}
              aria-label={formatDay(d, { weekday: "long", day: "numeric", month: "long" })}
              onClick={() => setDate(d)}
            >
              {formatDay(d, { weekday: "short" })}
              <strong>{Number(d.slice(8))}</strong>
              <i className={ws.data?.logs.some((l) => l.log_date === d) ? "logged" : ""} />
            </button>
          ))}
        </div>
      )}

      <div className="detail-layout">
        <div className="detail-column">
          {view === "day" ? (
            <>
              <Panel className="tone-lavender flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-extrabold">Protein</h2>
                  <Button variant="secondary" size="sm" onClick={openGoals}>
                    <Target size={16} />
                    Customize goals
                  </Button>
                </div>
                <div className="protein-number">
                  {shown(totals.protein)}
                  <small>g</small>
                </div>
                {goals && goals.protein > 0 ? (
                  <>
                    <div
                      className="capsules"
                      role="progressbar"
                      aria-label="Protein goal progress"
                      aria-valuemin={0}
                      aria-valuemax={goals.protein}
                      aria-valuenow={Math.min(Math.round(totals.protein), goals.protein)}
                    >
                      {Array.from({ length: 10 }, (_, i) => (
                        <i key={i}>
                          <b
                            style={{
                              height: `${Math.max(0, Math.min(1, (totals.protein / goals.protein) * 10 - i)) * 100}%`,
                            }}
                          />
                        </i>
                      ))}
                    </div>
                    <p className="small font-bold">
                      of {goals.protein} g personal goal ·{" "}
                      {Math.max(0, Math.round(goals.protein - totals.protein))} g to go
                    </p>
                  </>
                ) : (
                  <p className="small font-bold">
                    {guest
                      ? "Sign in to track what you eat."
                      : "No protein goal set. Just tracking."}
                  </p>
                )}
              </Panel>
              <div className="macro-tiles">
                {(["calories", "carbs", "fat"] as const).map((key) => (
                  <div key={key}>
                    {metricName[key]}
                    <strong>{shown(totals[key])}</strong>
                    <small>
                      {goals ? `of ${goals[key]} ${unit(key)}` : `${unit(key)} · no goal`}
                    </small>
                    {goals && (
                      <Meter
                        value={(totals[key] / (goals[key] || 1)) * 100}
                        label={`${metricName[key]} goal progress`}
                      />
                    )}
                  </div>
                ))}
              </div>
              {meals.map((category) => {
                const items = logs.filter((l) => l.meal === category);
                return (
                  <Panel key={category}>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-extrabold">{category}</h2>
                        <p className="muted small">
                          {items.length
                            ? `${Math.round(items.reduce((a, l) => a + Number(l.food_items?.protein ?? 0) * l.servings, 0))} g protein · ${Math.round(items.reduce((a, l) => a + Number(l.food_items?.calories ?? 0) * l.servings, 0))} kcal`
                            : "Nothing logged"}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label={`Add food to ${category}`}
                        onClick={() => openLog(category)}
                      >
                        <Plus size={18} />
                      </Button>
                    </div>
                    {items.length > 0 && (
                      <div className="list mt-2">
                        {items.map((l) => (
                          <div className="row" key={l.id}>
                            <span className="row-icon">
                              <Utensils size={18} />
                            </span>
                            <div className="row-body">
                              <h4>{l.food_items?.name ?? "Food"}</h4>
                              <p>
                                {l.servings} × {l.food_items?.serving_label} · estimate
                              </p>
                              <p className="font-bold">
                                {Math.round(Number(l.food_items?.calories ?? 0) * l.servings)} kcal
                              </p>
                            </div>
                            <div className="row-actions">
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Edit ${l.food_items?.name}`}
                                onClick={() => {
                                  setEdit(l.id);
                                  setFood(l.food_id);
                                  setServings(l.servings);
                                  setMeal(category);
                                  setQuery("");
                                  setOpen(true);
                                }}
                              >
                                <Edit3 size={17} />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Delete ${l.food_items?.name}`}
                                onClick={() => {
                                  if (window.confirm("Delete this meal entry?"))
                                    void ws.run({ action: "deleteFood", id: l.id });
                                }}
                              >
                                <Trash2 size={17} />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Panel>
                );
              })}
            </>
          ) : (
            <Panel>
              <SectionTitle
                title={`${formatDay(monday, { day: "numeric", month: "short" })} – ${formatDay(shift(monday, 6), { day: "numeric", month: "short" })}`}
                caption="Estimates from your recorded meals."
              />
              <div className="chips" role="group" aria-label="Chart nutrient">
                {metrics.map((m) => (
                  <button
                    type="button"
                    key={m}
                    aria-pressed={metric === m}
                    onClick={() => setMetric(m)}
                  >
                    {metricName[m]}
                  </button>
                ))}
              </div>
              <div className="week-chart">
                {week.map((d, i) => {
                  const value = weekTotals[i] ?? 0;
                  return (
                    <div key={d}>
                      <span>{guest ? "—" : Math.round(value)}</span>
                      <div className="bar-track" aria-hidden="true">
                        <span style={{ height: `${(value / chartMax) * 100}%` }} />
                      </div>
                      <span className="muted">{formatDay(d, { weekday: "short" })}</span>
                    </div>
                  );
                })}
              </div>
              <p className="fine-print mt-3">
                {metricName[metric]} in {unit(metric)} per day
                {metricGoal ? ` · personal goal ${metricGoal} ${unit(metric)}` : ""}.
              </p>
            </Panel>
          )}
        </div>

        <div className="detail-column">
          <Panel className="tone-apricot flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <MessageSquareText size={26} />
              {ai.data && (
                <Pill kind="white">
                  {ai.data.configured ? "Sarvam connected" : "Sarvam setup pending"}
                </Pill>
              )}
            </div>
            <h2 className="text-lg font-extrabold">Just tell us what you ate</h2>
            <p className="muted small">
              “Two eggs, a glass of milk and three chapatis.” Type in your language, then review the
              matched foods and portions before saving.
            </p>
            <Button
              variant="secondary"
              onClick={() => {
                if (ws.requireAccount()) setAiOpen(true);
              }}
            >
              Try conversational logging
            </Button>
          </Panel>
          <p className="fine-print">
            Nutrition values are estimates, not laboratory-verified measurements. Recipes, brands and
            portions vary. Goals are optional; FitStake does not prescribe a diet.
          </p>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{edit ? "Adjust your meal" : "What’s on your plate?"}</DialogTitle>
            <DialogDescription>
              Choose a food and portion. All values are labeled estimates.
            </DialogDescription>
          </DialogHeader>
          <div className="search-field">
            <Search size={18} />
            <Input
              aria-label="Search foods"
              placeholder="Search eggs, paneer, dal…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="food-results" role="group" aria-label="Food">
            {results.map((f) => (
              <button
                type="button"
                key={f.id}
                aria-pressed={food === f.id}
                onClick={() => setFood(f.id)}
              >
                <span>
                  {f.name}
                  <small>{f.serving_label}</small>
                </span>
                <span className="muted small whitespace-nowrap">
                  {Math.round(f.protein)} g protein
                </span>
              </button>
            ))}
            {!results.length && <p className="muted small">No foods match “{query}”.</p>}
          </div>
          {selected && (
            <div className="notice">
              <p className="font-bold">{selected.name} · estimate</p>
              <p>{selected.preparation}</p>
              <p>
                {Math.round(selected.protein * servings)} g protein ·{" "}
                {Math.round(selected.calories * servings)} kcal
              </p>
              <p className="muted">Source: {selected.source}</p>
            </div>
          )}
          <label className="field">
            Number of servings
            <span className="stepper">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Fewer servings"
                onClick={() =>
                  setServings((s) => Math.max(0.1, Math.round((s - 0.5) * 10) / 10))
                }
              >
                <Minus size={18} />
              </Button>
              <Input
                aria-label="Number of servings"
                type="number"
                inputMode="decimal"
                min={0.1}
                max={100}
                step={0.1}
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="More servings"
                onClick={() => setServings((s) => Math.min(100, Math.round((s + 0.5) * 10) / 10))}
              >
                <Plus size={18} />
              </Button>
            </span>
          </label>
          <div className="chips" role="group" aria-label="Meal">
            {meals.map((m) => (
              <button type="button" key={m} aria-pressed={meal === m} onClick={() => setMeal(m)}>
                {m}
              </button>
            ))}
          </div>
          <Button
            size="lg"
            disabled={!food || servings <= 0 || ws.pending}
            onClick={async () => {
              await ws.run({
                action: "logFood",
                ...(edit ? { id: edit } : {}),
                food_id: food,
                servings,
                meal,
                log_date: date,
              });
              setOpen(false);
              toast.success("Meal saved. A little fuel goes a long way.");
            }}
          >
            {ws.pending ? "Saving…" : "Save meal"}
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={goalOpen} onOpenChange={setGoalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Your goals. Your choice.</DialogTitle>
            <DialogDescription>
              Use personal targets or turn goals off. These are tracking preferences, not dietary
              advice.
            </DialogDescription>
          </DialogHeader>
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={goalForm.enabled}
              onChange={(e) => setGoalForm((f) => ({ ...f, enabled: e.target.checked }))}
            />
            Enable my nutrition goals
          </label>
          <div className="grid grid-cols-2 gap-3">
            {metrics.map((k) => (
              <label className="field" key={k}>
                {metricName[k]} ({unit(k)})
                <Input
                  aria-label={`${k} goal`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={goalForm[k]}
                  onChange={(e) => setGoalForm((f) => ({ ...f, [k]: Number(e.target.value) }))}
                />
              </label>
            ))}
          </div>
          <Button
            size="lg"
            disabled={ws.pending}
            onClick={async () => {
              await ws.run({ action: "goals", ...goalForm });
              setGoalOpen(false);
            }}
          >
            Save preferences
          </Button>
        </DialogContent>
      </Dialog>
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tell us what you ate</DialogTitle>
            <DialogDescription>
              Matched food records provide the estimates. Nothing is saved before your confirmation.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            aria-label="Describe your meal"
            value={aiText}
            maxLength={2000}
            onChange={(e) => setAiText(e.target.value)}
            placeholder="I ate two eggs and a glass of milk"
          />
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            Allow this meal description to be sent to Sarvam for extraction.
          </label>
          <Button
            disabled={!consent || !aiText || extracting}
            onClick={async () => {
              setExtracting(true);
              try {
                const r = await extract({
                  data: { text: aiText, language: ws.data?.profile.language ?? "en-IN", consent },
                });
                if (r.setupRequired)
                  toast.info(
                    "Sarvam is not connected yet. Manual meal logging is fully available.",
                  );
                else setExtracted(r.items);
              } catch (e) {
                toast.error(e instanceof Error ? e.message : "Please log manually.");
              } finally {
                setExtracting(false);
              }
            }}
          >
            {extracting ? "Extracting…" : "Extract foods"}
          </Button>
          {extracted.map((item, i) => (
            <div className="panel form-stack" key={i}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold">
                  Review item {i + 1}
                  {item.meal ? ` · ${item.meal}` : ""}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove item ${i + 1}`}
                  onClick={() => setExtracted((a) => a.filter((_, j) => j !== i))}
                >
                  <X size={18} />
                </Button>
              </div>
              <FieldSelect
                label={`Food ${i + 1}`}
                value={item.food_id}
                onChange={(v) =>
                  setExtracted((a) => a.map((x, j) => (j === i ? { ...x, food_id: v } : x)))
                }
                items={foods.map((f) => ({ value: f.id, label: f.name }))}
              />
              <label className="field">
                Servings
                <Input
                  type="number"
                  inputMode="decimal"
                  min={0.1}
                  step={0.1}
                  value={item.servings}
                  onChange={(e) =>
                    setExtracted((a) =>
                      a.map((x, j) => (j === i ? { ...x, servings: Number(e.target.value) } : x)),
                    )
                  }
                />
              </label>
            </div>
          ))}
          {!!extracted.length && (
            <Button
              size="lg"
              disabled={ws.pending}
              onClick={async () => {
                for (const item of extracted)
                  await ws.run({
                    action: "logFood",
                    food_id: item.food_id,
                    servings: item.servings,
                    meal: (meals as readonly string[]).includes(item.meal)
                      ? (item.meal as typeof meal)
                      : meal,
                    log_date: date,
                  });
                setAiOpen(false);
              }}
            >
              Confirm & save foods
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
