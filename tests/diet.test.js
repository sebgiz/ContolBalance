import { describe, it, expect } from "vitest";
import { recipeCaloriesPerServing, createRecipe } from "../app/src/diet.js";

describe("diet domain without DataStore", () => {
  it("computes recipe calories per serving", () => {
    const recipe = {
      servings: 2,
      ingredients: [
        { foodId: "rice-white", amountG: 200 },
        { foodId: "chicken-breast", amountG: 300 },
      ],
    };
    expect(recipeCaloriesPerServing(recipe)).toBe(378);
  });

  it("filters invalid ingredients when creating recipe", async () => {
    const recipe = await createRecipe({
      name: "Test",
      servings: 1,
      ingredients: [
        { foodId: "rice-white", amountG: 100 },
        { foodId: "", amountG: 0 },
      ],
    });
    expect(recipe.ingredients).toHaveLength(1);
  });
});
