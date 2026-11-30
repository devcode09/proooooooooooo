import {
  pgTable, uuid, text, boolean, timestamp, integer, serial, date, doublePrecision,
  uniqueIndex, index, primaryKey, customType,
} from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer; driverData: Buffer }>({
  dataType() { return "bytea"; },
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  dob: date("dob"),
  emailVerified: boolean("email_verified").notNull().default(false),
  role: text("role").notNull().default("student"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("users_email_uq").on(t.email)]);

export const sessions = pgTable("sessions", {
  id: text("id").primaryKey(), // sha256 of cookie token
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("sessions_user_idx").on(t.userId)]);

export const authTokens = pgTable("auth_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // verify | reset
  tokenHash: text("token_hash").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  usedAt: timestamp("used_at"),
}, (t) => [index("auth_tokens_hash_idx").on(t.tokenHash)]);

export const profiles = pgTable("profiles", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  branch: text("branch"),
  year: integer("year"),
  campus: text("campus"),
  bio: text("bio").notNull().default(""),
  hobbies: text("hobbies").array().notNull().default([]),
  skills: text("skills").array().notNull().default([]),
  favoriteMusic: text("favorite_music").notNull().default(""),
  favoriteActivities: text("favorite_activities").notNull().default(""),
  connectionModes: text("connection_modes").array().notNull().default([]),
  availableDays: text("available_days").array().notNull().default([]),
  timeSlots: text("time_slots").array().notNull().default([]),
  hasAvatar: boolean("has_avatar").notNull().default(false),
  avatarVersion: integer("avatar_version").notNull().default(0),
  onboarded: boolean("onboarded").notNull().default(false),
  lastSeenAt: timestamp("last_seen_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [index("profiles_campus_idx").on(t.campus), index("profiles_branch_idx").on(t.branch)]);

export const avatars = pgTable("avatars", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: bytea("data").notNull(),
});

export const interests = pgTable("interests", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  emoji: text("emoji").notNull().default("✨"),
}, (t) => [uniqueIndex("interests_slug_uq").on(t.slug)]);

export const userInterests = pgTable("user_interests", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  interestId: integer("interest_id").notNull().references(() => interests.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.userId, t.interestId] }), index("ui_interest_idx").on(t.interestId)]);

export const likes = pgTable("likes", {
  id: uuid("id").primaryKey().defaultRandom(),
  fromUser: uuid("from_user").notNull().references(() => users.id, { onDelete: "cascade" }),
  toUser: uuid("to_user").notNull().references(() => users.id, { onDelete: "cascade" }),
  mode: text("mode").notNull(), // dating | friendship | study
  kind: text("kind").notNull(), // like | super | pass | secret
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [
  uniqueIndex("likes_uq").on(t.fromUser, t.toUser, t.mode),
  index("likes_to_idx").on(t.toUser),
]);

export const matches = pgTable("matches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userA: uuid("user_a").notNull().references(() => users.id, { onDelete: "cascade" }),
  userB: uuid("user_b").notNull().references(() => users.id, { onDelete: "cascade" }),
  mode: text("mode").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("matches_uq").on(t.userA, t.userB, t.mode), index("matches_b_idx").on(t.userB)]);

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  type: text("type").notNull().default("direct"), // direct | channel
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const conversationMembers = pgTable("conversation_members", {
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  lastReadAt: timestamp("last_read_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.conversationId, t.userId] }), index("cm_user_idx").on(t.userId)]);

export const messages = pgTable("messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("messages_conv_idx").on(t.conversationId, t.createdAt)]);

export const typingStatus = pgTable("typing_status", {
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.conversationId, t.userId] })]);

export const campusChannels = pgTable("campus_channels", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  kind: text("kind").notNull(), // branch | year | campus | interest
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("channels_slug_uq").on(t.slug)]);

export const channelMembers = pgTable("channel_members", {
  channelId: uuid("channel_id").notNull().references(() => campusChannels.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.channelId, t.userId] })]);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type").notNull(), // like | match | message | request | announcement
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  link: text("link"),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("notif_user_idx").on(t.userId, t.createdAt)]);

export const announcements = pgTable("announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  campus: text("campus"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const reports = pgTable("reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  reporterId: uuid("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportedId: uuid("reported_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  details: text("details").notNull().default(""),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("reports_reported_idx").on(t.reportedId)]);

export const blockedUsers = pgTable("blocked_users", {
  blockerId: uuid("blocker_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  blockedId: uuid("blocked_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })]);

export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  accountVisible: boolean("account_visible").notNull().default(true),
  showOnline: boolean("show_online").notNull().default(true),
  showLikesYou: boolean("show_likes_you").notNull().default(true),
  allowMessagesFrom: text("allow_messages_from").notNull().default("matches"), // matches | everyone
  discoverCampus: text("discover_campus").notNull().default("any"), // any | same
  discoverMinAge: integer("discover_min_age").notNull().default(18),
  discoverMaxAge: integer("discover_max_age").notNull().default(35),
  mysteryOptIn: boolean("mystery_opt_in").notNull().default(false),
  notifyLikes: boolean("notify_likes").notNull().default(true),
  notifyMatches: boolean("notify_matches").notNull().default(true),
  notifyMessages: boolean("notify_messages").notNull().default(true),
  notifyAnnouncements: boolean("notify_announcements").notNull().default(true),
});

export const campusLocations = pgTable("campus_locations", {
  id: uuid("id").primaryKey().defaultRandom(),
  osmId: text("osm_id").notNull(),
  name: text("name").notNull(),
  category: text("category").notNull(), // cafe | food | study | hangout | facility
  campus: text("campus").notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  address: text("address").notNull().default(""),
  tags: text("tags").notNull().default(""),
  source: text("source").notNull().default("OpenStreetMap"),
  fetchedAt: timestamp("fetched_at").notNull().defaultNow(),
}, (t) => [uniqueIndex("loc_osm_uq").on(t.osmId, t.campus), index("loc_cat_idx").on(t.category)]);

export const mysterySessions = pgTable("mystery_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userA: uuid("user_a").notNull().references(() => users.id, { onDelete: "cascade" }),
  userB: uuid("user_b").notNull().references(() => users.id, { onDelete: "cascade" }),
  revealA: boolean("reveal_a").notNull().default(false),
  revealB: boolean("reveal_b").notNull().default(false),
  status: text("status").notNull().default("active"), // active | ended
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("mys_a_idx").on(t.userA), index("mys_b_idx").on(t.userB)]);

export const mysteryMessages = pgTable("mystery_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").notNull().references(() => mysterySessions.id, { onDelete: "cascade" }),
  senderId: uuid("sender_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("mysmsg_idx").on(t.sessionId, t.createdAt)]);

export const bestieMessages = pgTable("bestie_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  role: text("role").notNull(), // user | assistant
  content: text("content").notNull(),
  persona: text("persona").notNull().default("fun"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (t) => [index("bestie_user_idx").on(t.userId, t.createdAt)]);
