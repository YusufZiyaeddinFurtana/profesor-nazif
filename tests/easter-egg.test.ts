import test from "node:test";
import assert from "node:assert/strict";
import {
  canDiscoverSecretLesson,
  registerSecretLesson,
  secretVideoId,
} from "../src/features/easter-egg/discovery.ts";
test("secret lesson requires Hiligaynon and precisely the FTC Business Management overview", () => {
  for (const path of [
    "/egitimler/ftc/business-management",
    "/egitimler/ftc/business-management/",
  ])
    assert.ok(canDiscoverSecretLesson("hil", path));
  for (const locale of ["tr", "en", "zh-Hans"])
    assert.equal(
      canDiscoverSecretLesson(locale, "/egitimler/ftc/business-management"),
      false,
    );
  for (const path of [
    "/",
    "/admin",
    "/egitimler/frc/business-management",
    "/egitimler/fll/proje",
    "/egitimler/ftc/programming",
    "/egitimler/ftc/business-management/lesson-id",
    "/egitimler/ftc/business-management%2Fsecret",
  ])
    assert.equal(canDiscoverSecretLesson("hil", path), false);
  assert.equal(secretVideoId, "9K2Y-rfUy_4");
});
test("discovery command is scoped, reopens on repeated calls, and saved references stop working after cleanup", () => {
  const target: Parameters<typeof registerSecretLesson>[0] = {};
  let opened = 0;
  const dispose = registerSecretLesson(target, () => opened++);
  assert.equal(target.Nazif?.gizliDers(), true);
  assert.equal(target.Nazif?.gizliDers(), true);
  assert.equal(opened, 2);
  const stale = target.Nazif!.gizliDers;
  dispose();
  assert.equal(target.Nazif, undefined);
  assert.equal(stale(), false);
  assert.equal(opened, 2);
});
test("discovery cleanup preserves an existing namespace and never removes a replacement", () => {
  const original = { gizliDers: () => false };
  const target = { Nazif: original };
  const descriptor = Object.getOwnPropertyDescriptor(target, "Nazif");
  const dispose = registerSecretLesson(target, () => {});
  dispose();
  assert.deepEqual(
    Object.getOwnPropertyDescriptor(target, "Nazif"),
    descriptor,
  );
  const disposeAgain = registerSecretLesson(target, () => {});
  Object.defineProperty(target, "Nazif", {
    value: original,
    configurable: true,
  });
  disposeAgain();
  assert.equal(target.Nazif, original);
  const locked = {};
  Object.defineProperty(locked, "Nazif", {
    value: original,
    configurable: false,
  });
  assert.doesNotThrow(() => registerSecretLesson(locked, () => {})());
});
