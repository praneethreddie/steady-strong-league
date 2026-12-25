import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Search,
  Trash2,
  Utensils,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import { useFitStake } from "./fitstake-provider";
import { Panel, Pill, SectionTitle, Empty, Ring, FieldSelect } from "./fitstake-ui";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
export function NutritionPage() {
  const statusFn = useServerFn(getAiStatus);
  const ai = useQuery({ queryKey: ["ai-status"], queryFn: () => statusFn() });
  const ws = useFitStake();
  const [date, setDate] = useState(today());
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<string | undefined>();
  const [query, setQuery] = useState("");
  const [food, setFood] = useState("");
  const [servings, setServings] = useState(1);
  const [meal, setMeal] = useState<"Breakfast" | "Lunch" | "Dinner" | "Snacks">("Breakfast");
  const [goalOpen, setGoalOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiText, setAiText] = useState("");
  const [consent, setConsent] = useState(false);
  const [extracted, setExtracted] = useState<{ food_id: string; servings: number; meal: string }[]>(
    [],
  );
  const extract = useServerFn(extractFoods);
  const logs = ws.data?.logs.filter((l) => l.log_date === date) ?? [];
  const foods = ws.publicData.foods;
  const selected = foods.find((f) => f.id === food);
  const totals = logs.reduce(
    (a, l) => ({
      protein: a.protein + Number(l.food_items?.protein ?? 0) * l.servings,
      carbs: a.carbs + Number(l.food_items?.carbs ?? 0) * l.servings,
      fat: a.fat + Number(l.food_items?.fat ?? 0) * l.servings,
      calories: a.calories + Number(l.food_items?.calories ?? 0) * l.servings,
    }),
    { protein: 0, carbs: 0, fat: 0, calories: 0 },
  );
  const [goalForm, setGoalForm] = useState({
    enabled: ws.data?.goals.enabled ?? false,
    protein: ws.data?.goals.protein ?? 100,
    carbs: ws.data?.goals.carbs ?? 250,
    fat: ws.data?.goals.fat ?? 70,
    calories: ws.data?.goals.calories ?? 2200,
  });
  const move = (n: number) => {
    const d = new Date(date + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    setDate(d.toISOString().slice(0, 10));
  };
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">FUEL, NOT RESTRICTION</div>
          <h1>A little nourishment. A lot of possibility.</h1>
          <p>Keep track of what fuels you. Your goals are always your choice.</p>
        </div>
        <Button
          onClick={() => {
            if (ws.requireAccount()) {
              setEdit(undefined);
              setFood("");
              setServings(1);
              setOpen(true);
            }
          }}
        >
          <Plus size={16} />
          Log a meal
        </Button>
      </div>
      <div className="nutrition-toolbar">
        <div className="date-navigation">
          <Button variant="ghost" size="icon" aria-label="Previous day" onClick={() => move(-1)}>
            <ChevronLeft size={18} />
          </Button>
          <Input
            aria-label="Nutrition date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          <Button variant="ghost" size="icon" aria-label="Next day" onClick={() => move(1)}>
            <ChevronRight size={18} />
          </Button>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            if (ws.requireAccount()) {
              setGoalForm({
                enabled: ws.data?.goals.enabled ?? false,
                protein: ws.data?.goals.protein ?? 100,
                carbs: ws.data?.goals.carbs ?? 250,
                fat: ws.data?.goals.fat ?? 70,
                calories: ws.data?.goals.calories ?? 2200,
              });
              setGoalOpen(true);
            }
          }}
        >
          Customize goals
        </Button>
      </div>
      <div className="nutrition-stats">
        {(["calories", "protein", "carbs", "fat"] as const).map((key, i) => (
          <Panel key={key}>
            <span
              className={`macro-dot ${key === "protein" ? "protein" : key === "carbs" ? "carbs" : "fat"}`}
            />
            <p>{key === "calories" ? "Energy" : key.charAt(0).toUpperCase() + key.slice(1)}</p>
            <strong>
              {Math.round(totals[key])}
              <small>{key === "calories" ? " kcal" : " g"}</small>
            </strong>
            <span className="muted text-xs">
              {ws.data?.goals.enabled
                ? `of ${ws.data.goals[key]} ${key === "calories" ? "kcal" : "g"} personal goal`
                : "No goal set · just tracking"}
            </span>
            <div className="thin-progress">
              <span
                style={{
                  width: `${ws.data?.goals.enabled ? Math.min(100, (totals[key] / (ws.data.goals[key] || 1)) * 100) : 0}%`,
                }}
              />
            </div>
          </Panel>
        ))}
      </div>
      <div className="detail-grid">
        <div className="meal-list">
          {(["Breakfast", "Lunch", "Dinner", "Snacks"] as const).map((category) => (
            <Panel key={category}>
              <SectionTitle
                title={category}
                action={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (ws.requireAccount()) {
                        setMeal(category);
                        setEdit(undefined);
                        setOpen(true);
                      }
                    }}
                  >
                    <Plus size={16} />
                    Add food
                  </Button>
                }
              />
              {logs
                .filter((l) => l.meal === category)
                .map((l) => (
                  <div className="food-log-row" key={l.id}>
                    <span className="food-icon">
                      <Utensils size={19} />
                    </span>
                    <div>
                      <h4>{l.food_items?.name ?? "Food"}</h4>
                      <p>
                        {l.servings} × {l.food_items?.serving_label} · estimate
                      </p>
                    </div>
                    <strong>
                      {Math.round(Number(l.food_items?.calories ?? 0) * l.servings)}
                      <small> kcal</small>
                    </strong>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${l.food_items?.name}`}
                      onClick={() => {
                        setEdit(l.id);
                        setFood(l.food_id);
                        setServings(l.servings);
                        setMeal(category);
                        setOpen(true);
                      }}
                    >
                      <Edit3 size={15} />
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
                      <Trash2 size={15} />
                    </Button>
                  </div>
                ))}
              {!logs.some((l) => l.meal === category) && (
                <p className="meal-empty">A clean slate. Add what you’ve enjoyed.</p>
              )}
            </Panel>
          ))}
        </div>
        <div>
          <Panel className="food-ai-card">
            <WandSparkles size={28} />
            {ai.data && (
              <Pill kind="neutral">
                {ai.data.configured ? "SARVAM CONNECTED" : "SARVAM SETUP PENDING"}
              </Pill>
            )}
            <h3>Just tell us what you ate.</h3>
            <p>
              “Two eggs, a glass of milk
              <br />
              and three chapatis.”
            </p>
            <small>Type in your language. Review matched foods and portions before saving.</small>
            <Button
              variant="outline"
              onClick={() => {
                if (ws.requireAccount()) setAiOpen(true);
              }}
            >
              Try conversational logging <ChevronRight size={15} />
            </Button>
          </Panel>
          <Panel className="mt-5">
            <SectionTitle
              title="Your last 7 days"
              caption="Nutrition estimates from your recorded meals."
            />
            {Array.from({ length: 7 }, (_, i) => {
              const d = new Date(today() + "T00:00:00Z");
              d.setUTCDate(d.getUTCDate() - 6 + i);
              const dt = d.toISOString().slice(0, 10);
              const dayLogs = ws.data?.logs.filter((l) => l.log_date === dt) ?? [];
              const p = dayLogs.reduce(
                (a, l) => a + Number(l.food_items?.protein ?? 0) * l.servings,
                0,
              );
              return (
                <div className="history-row" key={dt}>
                  <span>{d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}</span>
                  <div className="thin-progress">
                    <span style={{ width: `${Math.min(100, (p / 100) * 100)}%` }} />
                  </div>
                  <strong>{Math.round(p)} g</strong>
                </div>
              );
            })}
          </Panel>
          <p className="fine-print mt-4">
            Nutrition values are estimates, not laboratory-verified measurements. Recipes, brands
            and portions vary. Goals are optional; FitStake does not prescribe a diet.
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
          <Input
            aria-label="Search foods"
            placeholder="Search eggs, paneer, dal…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <FieldSelect
            label="Food"
            value={food}
            onChange={setFood}
            items={foods
              .filter((f) => f.name.toLowerCase().includes(query.toLowerCase()))
              .map((f) => ({ value: f.id, label: `${f.name} · ${f.serving_label}` }))}
          />
          {selected && (
            <div className="food-source">
              <Pill kind="neutral">ESTIMATE</Pill>
              <p>{selected.preparation}</p>
              <p>
                {Math.round(selected.protein * servings)} g protein ·{" "}
                {Math.round(selected.calories * servings)} kcal
              </p>
              <small>{selected.source}</small>
            </div>
          )}
          <div className="form-two">
            <label className="field">
              Number of servings
              <Input
                aria-label="Number of servings"
                type="number"
                min={0.1}
                max={100}
                step={0.1}
                value={servings}
                onChange={(e) => setServings(Number(e.target.value))}
              />
            </label>
            <FieldSelect
              label="Meal"
              value={meal}
              onChange={(v) => setMeal(v as typeof meal)}
              items={["Breakfast", "Lunch", "Dinner", "Snacks"].map((m) => ({
                value: m,
                label: m,
              }))}
            />
          </div>
          <Button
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
            Save meal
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
          {(["protein", "carbs", "fat", "calories"] as const).map((k) => (
            <label className="field" key={k}>
              {k} ({k === "calories" ? "kcal" : "g"})
              <Input
                aria-label={`${k} goal`}
                type="number"
                min={0}
                value={goalForm[k]}
                onChange={(e) => setGoalForm((f) => ({ ...f, [k]: Number(e.target.value) }))}
              />
            </label>
          ))}
          <Button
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
          <Input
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
            disabled={!consent || !aiText}
            onClick={async () => {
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
              }
            }}
          >
            Extract foods
          </Button>
          {extracted.map((item, i) => (
            <div className="form-two" key={i}>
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
              onClick={async () => {
                for (const item of extracted)
                  await ws.run({
                    action: "logFood",
                    food_id: item.food_id,
                    servings: item.servings,
                    meal: ["Breakfast", "Lunch", "Dinner", "Snacks"].includes(item.meal)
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
    </>
  );
}
