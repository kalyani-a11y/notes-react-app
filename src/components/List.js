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

  render() {
    const {
      notes,
      getNote,
      deleteNote,
      searchQuery,
      page,
      hasMore,
      isLoadingNotes,
      goToPage
    } = this.props;

    const cards = notes.map((note, index) => {
      return (
        <NoteCard
          key={index}
          index={index}
          note={note}
          getNote={getNote}
          deleteNote={deleteNote}
        />
      );
    });

    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: '15px' }}>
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