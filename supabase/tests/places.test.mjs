import assert from "node:assert/strict";
import { test } from "node:test";
import { choosePlace, parsePlace } from "../functions/_shared/places.ts";
const at = (name, country_code, population, more = {}) => ({ name, country_code, population, latitude: 0, longitude: 0, ...more });

test("Goa means Goa in India, not Genoa", () => {
  assert.equal(parsePlace("Goa", "IN").name, "Panjim");
  assert.equal(parsePlace("goa, India", "US").name, "Panjim");
  assert.equal(parsePlace("Goa, Philippines", "IN").name, "goa");
  assert.equal(choosePlace([at("Genoa", "IT", 580097), at("Goa", "PH", 20936)], "goa", [], "PH").country_code, "PH");
});
test("the bigger or nearer town wins, and a hint decides", () => {
  const list = [at("Hyderabad", "PK", 1700000, { country: "Pakistan" }), at("Hyderābād", "IN", 6800000, { country: "India" })];
  assert.equal(choosePlace(list, "hyderabad", [], "IN").country_code, "IN");
  assert.equal(choosePlace(list, "hyderabad", ["pakistan"], "IN").country_code, "PK");
  assert.equal(choosePlace([at("Paris", "US", 25000), at("Paris", "FR", 2138551)], "paris", [], "IN").country_code, "FR");
  assert.equal(choosePlace([], "nowhere", []), null);
});
