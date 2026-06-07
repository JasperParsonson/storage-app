-- ============================================
-- StorageFinder - Supabase Schema
-- Run this in your Supabase SQL editor
-- ============================================

-- Rooms: the physical space the user maps out
CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'My Room',
  width INTEGER NOT NULL DEFAULT 800,
  height INTEGER NOT NULL DEFAULT 600,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Storage units: shelves, drawers, boxes, etc. placed in the room
CREATE TABLE storage_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID REFERENCES rooms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('shelf', 'drawer', 'box', 'cabinet', 'wardrobe', 'desk')),
  -- Position in the room (pixels from top-left)
  pos_x INTEGER NOT NULL DEFAULT 0,
  pos_y INTEGER NOT NULL DEFAULT 0,
  width INTEGER NOT NULL DEFAULT 120,
  height INTEGER NOT NULL DEFAULT 80,
  color TEXT NOT NULL DEFAULT '#2A2A3E',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Items: things stored inside storage units
CREATE TABLE items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_unit_id UUID REFERENCES storage_units(id) ON DELETE SET NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE rooms DISABLE ROW LEVEL SECURITY;
ALTER TABLE storage_units DISABLE ROW LEVEL SECURITY;
ALTER TABLE items DISABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own rooms" ON rooms
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users manage own storage units" ON storage_units
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users manage own items" ON items
  FOR ALL USING (auth.uid() = user_id);

-- Indexes for performance
CREATE INDEX idx_storage_units_room ON storage_units(room_id);
CREATE INDEX idx_items_storage_unit ON items(storage_unit_id);
CREATE INDEX idx_items_user ON items(user_id);
CREATE INDEX idx_items_name ON items USING gin(to_tsvector('english', name));
