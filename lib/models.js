// ─── Model Classes ────────────────────────────────────────────────────────────


export class Room {
  constructor(data) {
    this.id        = data.id;
    this.name      = data.name;
    this.createdAt = data.created_at;
  }

  // Returns a label showing the room name
  getLabel() {
    return this.name;
  }
}

export class StorageUnit {
  constructor(data) {
    this.id         = data.id;
    this.room_id    = data.room_id;
    this.name       = data.name;
    this.type       = data.type;
    this.pos_x      = data.pos_x;
    this.pos_y      = data.pos_y;
    this.width      = data.width;
    this.height     = data.height;
    this.color      = data.color;
    this.items      = data.items;
    this._itemCount = data.items?.length ?? 0;
  }

  hasItems() {
    return this._itemCount > 0;
  }

  getLabel() {
    return `${this.name} (${this.type})`;
  }

  getPosition() {
    return { pos_x: this.pos_x, pos_y: this.pos_y };
  }

  getSize() {
    return { width: this.width, height: this.height };
  }
}

export class Item {
  constructor(data) {
    this.id            = data.id;
    this.name          = data.name;
    this.description   = data.description ?? '';
    this.storageUnitId = data.storage_unit_id;
    this.storageUnit   = data.storage_units
      ? new StorageUnit(data.storage_units)
      : null;
    this.createdAt     = data.created_at;
  }

  // Returns where this item is stored
  getLocation() {
    return this.storageUnit?.name ?? 'Unassigned';
  }

  // Returns true if item matches a search query
  matchesSearch(query) {
    return this.name.toLowerCase().includes(query.toLowerCase());
  }
}