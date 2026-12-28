import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

test("verified assessments and video are both required for persistent, private achievements", async () => {
  const db = new PGlite();
  const admin = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const student = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const other = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create schema storage;
      create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid default gen_random_uuid(),bucket_id text,name text);
      alter table storage.objects enable row level security;
      grant usage on schema public,auth,storage to authenticated,anon,service_role;
    `);
    const migrations = new URL("../supabase/migrations/", import.meta.url);
    for (const file of (await readdir(migrations)).filter((name) => name.endsWith(".sql")).sort()) {
      await db.exec(await readFile(new URL(file, migrations), "utf8"));
    }
    await db.exec(`
      insert into auth.users values ('${admin}','{}'),('${student}','{}'),('${other}','{}');
      insert into public.user_roles(user_id,role) values ('${admin}','admin');
      set role authenticated;
    `);
    const actAs = (id: string) => db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
    const quiz = {
      kind: "quiz", prompt: "Check your understanding",
      questions: Array.from({length: 5}, (_, index) => ({ prompt: `Question ${index+1}`, options: ["correct","wrong"], answers: ["correct"] })),
    };
    const publish = (id: string, courseId: string, assessment: unknown) =>
      db.query("select public.admin_save_lesson($1::jsonb)", [JSON.stringify({
        id, courseId, assessment, title: "Test title", summary: "Description", longDescription: "Full description",
        videoId: "abcdefghijk", duration: 20, sortOrder: 1, publish: true,
      })]);
    await actAs(admin);
    await assert.rejects(publish("invalid-quiz", "frc/electronics", null), { code: "22023" });
    await publish("electronics-new", "frc/electronics", quiz);
    await publish("media-new", "frc/media", quiz);
    await publish("outreach-new", "frc/outreach", { kind: "written", prompt: "Activity plan", rubric: ["Audience","Impact"] });

    const tasks = async () => (await db.query<{ tasks: any[] }>("select public.my_achievement_tasks() as tasks")).rows[0].tasks;
    const submit = async (lesson: string, response: unknown) =>
      (await db.query<{ result: any }>("select public.submit_lesson_assessment($1,$2::jsonb) result", [lesson,JSON.stringify(response)])).rows[0].result;
    const watch = async (lesson: string) => {
      for (const [start, end] of [[0,10],[10,19]]) {
        await db.query("select public.record_lesson_watch($1,$2,$3)", [lesson,start,end]);
      }
    };

    await actAs(student);
    const first = await tasks();
    assert.equal(first.length,11);
    assert.ok(first.every((task) => task.award === null));
    const view = (await db.query<{ lesson: any }>("select public.my_lesson_assessment('electronics-new') lesson")).rows[0].lesson;
    assert.deepEqual(view.questions[0], { prompt:"Question 1", options:["correct","wrong"] });
    await assert.rejects(db.query("select public.complete_lesson_exercise('electronics-new')"));
    await assert.rejects(db.query("select public.admin_assessment_queue()"));
    const failed = await submit("electronics-new", ["correct","correct","correct","wrong","wrong"]);
    assert.equal(failed.status,"retry");
    await watch("electronics-new");
    assert.equal((await tasks())[0].earned_at,null);
    const passed = await submit("electronics-new", [" CORRECT ","correct","correct","correct","wrong"]);
    assert.equal(passed.status,"passed");
    assert.equal((await submit("electronics-new", ["wrong"])).id,passed.id);
    const earned = (await tasks()).filter((task) => task.award).map((task) => task.id);
    assert.deepEqual(earned,["B01","B04","B07"]);

    await watch("media-new");
    await submit("media-new",Array(5).fill("correct"));
    await watch("outreach-new");
    const pending = await submit("outreach-new","Define the audience, then track the impact.");
    assert.equal(pending.status,"pending");
    assert.equal((await tasks()).find((task) => task.id==="B10").earned_at,null);
    await actAs(other);
    assert.ok((await tasks()).every((task) => task.award===null));
    assert.equal((await db.query<{ lesson: any }>("select public.my_lesson_assessment('outreach-new') lesson")).rows[0].lesson.submission,null);
    await actAs(admin);
    await db.query("select public.admin_review_assessment($1,true,'Good plan')",[pending.id]);
    await actAs(student);
    const finished = await tasks();
    assert.deepEqual(finished.filter((task) => task.award).map((task) => task.id),["B01","B04","B07","B09","B10","B11"]);
    await db.query("select public.acknowledge_achievements(array['B01','B11'])");
    assert.ok((await tasks()).filter((task) => ["B01","B11"].includes(task.id)).every((task) => task.announced_at));
    assert.equal((await db.query("select course_id from public.course_completions")).rows.length,3);
    await db.exec("reset role; update public.lesson_materials set is_published=false where lesson_id='outreach-new'; set role authenticated;");
    assert.ok((await tasks()).find((task) => task.id==="B10").earned_at);

    await actAs(admin);
    await publish("blocks-new", "fll/programlama", {
      kind: "blocks", prompt: "Put the steps in order", blocks: ["Move", "Start"], order: [1, 0],
    });
    const notebook = { nbformat: 4, nbformat_minor: 5, metadata: {}, cells: [] };
    await publish("notebook-new", "ftc/programming", {
      kind: "notebook", prompt: "Complete the notebook", notebook: JSON.stringify(notebook), graderKey: "intro",
    });
    await actAs(student);
    assert.equal((await submit("blocks-new", [0, 1])).status, "retry");
    assert.equal((await submit("blocks-new", [1, 0])).status, "passed");
    assert.equal((await tasks()).find((task) => task.id === "B06").earned_at, null);
    await watch("blocks-new");
    assert.ok((await tasks()).find((task) => task.id === "B06").earned_at);
    await assert.rejects(submit("notebook-new", { nbformat: 3, cells: [] }), { code: "22023" });
    const notebookAttempt = await submit("notebook-new", notebook);
    assert.equal(notebookAttempt.status, "pending");
    await assert.rejects(db.query("select public.finish_assessment_grading($1,null,true,'')", [notebookAttempt.id]), { code: "42501" });
    await actAs(admin);
    await db.query("select public.admin_review_assessment($1,false,'Try again')", [notebookAttempt.id]);
    await actAs(student);
    const nextAttempt = await submit("notebook-new", notebook);
    assert.equal(nextAttempt.status, "pending");
    assert.notEqual(nextAttempt.id, notebookAttempt.id);

    await actAs(admin);
    await publish("first-intro", "first/giris", quiz);
    await actAs(other);
    const intro = await db.query(
      "select program, lesson_group, topic from public.lesson_catalog where id='first-intro'",
    );
    assert.deepEqual(intro.rows, [
      { program: "FIRST", lesson_group: "FIRST’e Giriş", topic: "FIRST’e Giriş" },
    ]);
    await watch("first-intro");
    await submit("first-intro", Array(5).fill("correct"));
    assert.deepEqual(
      (await tasks()).filter((task) => task.award).map((task) => task.id),
      ["B01", "B04"],
    );
  } finally {
    await db.close();
  }
});
