import React, { Component } from 'react';
import NoteCard from './NoteCard';

class List extends Component {
  componentWillMount() {
    // Initial load uses server-side pagination + (optional) search query via parent state.
    this.props.getNotes();
  }

  // PUBLIC_INTERFACE
  onSearchChange = (e) => {
    /** Update the search query; resets pagination to page 1 in the parent. */
    this.props.setSearchQuery(e.target.value);
  }

  // PUBLIC_INTERFACE
  onTagFilterChange = (e) => {
    /** Update tag filter; resets pagination to page 1 in the parent. */
    this.props.setFilter({ tag: e.target.value });
  }

  render() {
    const {
      notes,
      getNote,
      deleteNote,
      searchQuery,
      filters,
      selectedNoteIds,
      toggleNoteSelection,
      clearSelection,
      bulkDeleteSelectedNotes,
      isBulkDeleting,
      page,
      hasMore,
      isLoadingNotes,
      goToPage
    } = this.props;

    const selectedCount = Object.keys(selectedNoteIds || {}).filter((k) => selectedNoteIds[k]).length;

    const cards = notes.map((note, index) => {
      return (
        <div
          key={note.id || index}
          style={{
            position: 'relative',
            display: 'inline-block'
          }}
        >
          <label
            style={{
              position: 'absolute',
              top: '10px',
              left: '10px',
              zIndex: 5,
              background: 'rgba(255,255,255,0.9)',
              borderRadius: '4px',
              padding: '2px 6px',
              fontFamily: "'Assistant', sans-serif",
              fontSize: '0.9em',
              cursor: 'pointer',
              userSelect: 'none'
            }}
            aria-label={`Select note ${note.title || ''}`}
          >
            <input
              type="checkbox"
              checked={Boolean(selectedNoteIds && selectedNoteIds[note.id])}
              onChange={() => toggleNoteSelection(note.id)}
              style={{ marginRight: '6px' }}
            />
            Select
          </label>
          <NoteCard
            index={index}
            note={note}
            getNote={getNote}
            deleteNote={deleteNote}
          />
        </div>
      );
    });

    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '15px', flexWrap: 'wrap', gap: '10px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={this.onSearchChange}
            placeholder="Search notes..."
            aria-label="Search notes"
            style={{
              width: '320px',
              padding: '10px 12px',
              borderRadius: '4px',
              border: '1px solid #ddd',
              fontFamily: "'Assistant', sans-serif"
            }}
          />

          <input
            type="text"
            value={(filters && filters.tag) || ''}
            onChange={this.onTagFilterChange}
            placeholder="Filter by tag..."
            aria-label="Filter notes by tag"
            style={{
              width: '220px',
              padding: '10px 12px',
              borderRadius: '4px',
              border: '1px solid #ddd',
              fontFamily: "'Assistant', sans-serif"
            }}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginTop: '12px' }}>
          <button
            onClick={bulkDeleteSelectedNotes}
            disabled={selectedCount === 0 || isBulkDeleting}
            style={{
              height: '36px',
              padding: '0 12px',
              borderRadius: '4px',
              border: 'none',
              background: selectedCount === 0 || isBulkDeleting ? '#bdc3c7' : '#c0392b',
              color: 'white',
              cursor: selectedCount === 0 || isBulkDeleting ? 'default' : 'pointer',
              fontFamily: "'Assistant', sans-serif",
              fontWeight: 'bold'
            }}
            aria-label="Bulk delete selected notes"
          >
            {isBulkDeleting ? 'Deleting...' : `Delete Selected (${selectedCount})`}
          </button>

          <button
            onClick={clearSelection}
            disabled={selectedCount === 0 || isBulkDeleting}
            style={{
              height: '36px',
              padding: '0 12px',
              borderRadius: '4px',
              border: 'none',
              background: selectedCount === 0 || isBulkDeleting ? '#bdc3c7' : '#7f8c8d',
              color: 'white',
              cursor: selectedCount === 0 || isBulkDeleting ? 'default' : 'pointer',
              fontFamily: "'Assistant', sans-serif",
              fontWeight: 'bold'
            }}
            aria-label="Clear selected notes"
          >
            Clear Selection
          </button>
        </div>

        <div className="list-container">
          {cards}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', marginBottom: '30px' }}>
          <button
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1 || isLoadingNotes}
            style={{
              height: '36px',
              padding: '0 12px',
              borderRadius: '4px',
              border: 'none',
              background: page <= 1 ? '#bdc3c7' : '#3498db',
              color: 'white',
              cursor: page <= 1 ? 'default' : 'pointer',
              fontFamily: "'Assistant', sans-serif",
              fontWeight: 'bold'
            }}
          >
            Prev
          </button>

          <div style={{ lineHeight: '36px', fontFamily: "'Assistant', sans-serif" }}>
            Page {page}
            {isLoadingNotes ? ' (loading...)' : ''}
          </div>

          <button
            onClick={() => goToPage(page + 1)}
            disabled={!hasMore || isLoadingNotes}
            style={{
              height: '36px',
              padding: '0 12px',
              borderRadius: '4px',
              border: 'none',
              background: !hasMore ? '#bdc3c7' : '#3498db',
              color: 'white',
              cursor: !hasMore ? 'default' : 'pointer',
              fontFamily: "'Assistant', sans-serif",
              fontWeight: 'bold'
            }}
          >
            Next
          </button>
        </div>
      </div>
    );
  }
}

export default List;