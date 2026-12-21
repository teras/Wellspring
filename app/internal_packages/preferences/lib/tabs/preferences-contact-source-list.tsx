import React, { Component } from 'react';
import { localized } from 'mailspring-exports';
import { SettingsAddRow, SettingsGroup, SettingsLinkRow } from 'mailspring-component-kit';

export interface CardDAVSource {
  id: string;
  name: string;
  url: string;
  username: string;
  enabled: boolean;
}

interface PreferencesContactSourceListProps {
  sources: CardDAVSource[];
  onAddSource: () => void;
  onSelectSource: (source: CardDAVSource) => void;
}

class PreferencesContactSourceList extends Component<PreferencesContactSourceListProps> {
  render() {
    return (
      <SettingsGroup heading={localized('CardDAV Sources')}>
        {this.props.sources.map((source) => (
          <SettingsLinkRow
            key={source.id}
            label={
              <>
                <div className="source-name">{source.name || localized('New CardDAV Source')}</div>
                <div className="source-subtext">{source.url || localized('No URL configured')}</div>
              </>
            }
            tag={!source.enabled && localized('Disabled')}
            onClick={() => this.props.onSelectSource(source)}
          />
        ))}
        <SettingsAddRow label={localized('Add CardDAV Source')} onClick={this.props.onAddSource} />
      </SettingsGroup>
    );
  }
}

export default PreferencesContactSourceList;
