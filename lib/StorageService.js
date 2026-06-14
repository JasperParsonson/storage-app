import { Item, Room, StorageUnit } from './StorageService';
import { supabase } from './supabase';

// ─── StorageService ───────────────────────────────────────────────────────────


export class StorageService {

  // ── Rooms ──────────────────────────────────────────────────────────────

  // Fetch all rooms for the current user
  async getRooms() {
    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .order('created_at');
    if (error) throw new Error(`Failed to load rooms: ${error.message}`);
    return data.map((r) => new Room(r));
  }

  // Create a new room and return it
  async createRoom(name) {
    const { data, error } = await supabase
      .from('rooms')
      .insert({ name })
      .select('*')
      .single();
    if (error) throw new Error(`Failed to create room: ${error.message}`);
    return new Room(data);
  }

  // Delete a room by ID
  async deleteRoom(roomId) {
    const { error } = await supabase
      .from('rooms')
      .delete()
      .eq('id', roomId);
    if (error) throw new Error(`Failed to delete room: ${error.message}`);
  }

  // ── Storage Units ──────────────────────────────────────────────────────

  // Fetch all storage units in a room
  async getUnits(roomId) {
    const { data, error } = await supabase
      .from('storage_units')
      .select('*, items(id)')
      .eq('room_id', roomId)
      .order('created_at');
    if (error) throw new Error(`Failed to load units: ${error.message}`);
    return data.map((u) => new StorageUnit(u));
  }

  // Create a new storage unit
  async createUnit({ roomId, name, type, posX, posY, width, height, color }) {
    const { data, error } = await supabase
      .from('storage_units')
      .insert({
        room_id: roomId,
        name, type, color,
        pos_x: posX, pos_y: posY,
        width, height,
      })
      .select('*')
      .single();
    if (error) throw new Error(`Failed to create unit: ${error.message}`);
    return new StorageUnit(data);
  }

  // Update a unit's position
  async updateUnitPosition(unitId, x, y) {
    const { error } = await supabase
      .from('storage_units')
      .update({ pos_x: x, pos_y: y })
      .eq('id', unitId);
    if (error) throw new Error(`Failed to update position: ${error.message}`);
  }

  // Update a unit's size and position (for resize with corner handles)
  async updateUnitSize(unitId, width, height, x, y) {
    const { error } = await supabase
      .from('storage_units')
      .update({ width, height, pos_x: x, pos_y: y })
      .eq('id', unitId);
    if (error) throw new Error(`Failed to update size: ${error.message}`);
  }

  // Delete a storage unit
  async deleteUnit(unitId) {
    const { error } = await supabase
      .from('storage_units')
      .delete()
      .eq('id', unitId);
    if (error) throw new Error(`Failed to delete unit: ${error.message}`);
  }

  // ── Items ──────────────────────────────────────────────────────────────

  // Fetch all items in a storage unit
  async getItems(unitId) {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('storage_unit_id', unitId)
      .order('created_at');
    if (error) throw new Error(`Failed to load items: ${error.message}`);
    return data.map((i) => new Item(i));
  }

  // Search items by name across all units
  async searchItems(query) {
    const { data, error } = await supabase
      .from('items')
      .select('*, storage_units(id, name, type, color)')
      .ilike('name', `%${query}%`)
      .limit(30);
    if (error) throw new Error(`Search failed: ${error.message}`);
    return data.map((i) => new Item(i));
  }

  // Check if an item name already exists (for duplicate prevention)
  async itemNameExists(name) {
    const { data, error } = await supabase
      .from('items')
      .select('id, name, storage_units(name)')
      .ilike('name', name.trim())
      .limit(1);
    if (error) throw new Error(`Failed to check name: ${error.message}`);
    return data.length > 0 ? data[0] : null;
  }

  // Add an item to a storage unit
  async addItem({ unitId, name, description }) {
    const { data, error } = await supabase
      .from('items')
      .insert({
        storage_unit_id: unitId,
        name: name.trim(),
        description: description?.trim() || null,
      })
      .select('*')
      .single();
    if (error) throw new Error(`Failed to add item: ${error.message}`);
    return new Item(data);
  }

  // Delete an item
  async deleteItem(itemId) {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', itemId);
    if (error) throw new Error(`Failed to delete item: ${error.message}`);
  }
}

// Export a single shared instance so all screens use the same object
export const storageService = new StorageService();