/**
 * Jawna rejestracja modułów wbudowanych — PRZY IMPORCIE tego pliku, nie
 * auto-discovery (REUSE-FIRST/prostota V1, brak build stepu w V1 nie daje
 * korzyści z leniwego ładowania per moduł — patrz RESEARCH_NOTES §11).
 * Importowany raz przez dashboard.js przed pierwszym użyciem registry.
 */
import { registerModule } from "../moduleRegistry.js";
import sleepModule from "./sleep.js";
import workModule from "./work.js";
import activityModule from "./activity.js";
import tasksModule from "./tasks.js";
import dietModule from "./diet.js";
import budgetModule from "./budget.js";

registerModule(sleepModule);
registerModule(workModule);
registerModule(activityModule);
registerModule(tasksModule);
registerModule(dietModule);
registerModule(budgetModule);
