from app.assistant.client import decide, suggest_similar
from app.assistant.schemas import AlbumReference, ChatRequest, ChatResponse, SimilarAlbums
from app.assistant.catalog import album_list, editions, normalize


def answer(chat: ChatRequest) -> ChatResponse:
    decision = decide(chat)
    if decision.action == "refuse":
        return ChatResponse(reply="Só posso ajudar com música e discos. Que álbum você quer conhecer?")
    if decision.action == "albums" and decision.artist:
        targets, releases = album_list(decision)
        if not targets:
            return ChatResponse(reply="Não encontrei álbuns suficientes para montar a lista. Confira o artista.")
        lines = [f"{title} ({year})" if year else title for title, year, _ in targets]
        reply = decision.artist + ":\n" + "\n".join(
            f"{n}. {line}" for n, line in enumerate(lines, 1)
        )
        if len(releases) < len(targets):
            reply += "\nAlgumas edições não foram encontradas no formato disponível."
        return ChatResponse(reply=reply, releases=releases)
    reply = decision.reply.strip()
    if decision.action == "search" and decision.query.strip():
        query = decision.query.strip()
        title = decision.titles[0] if decision.titles else ""
        if query.isdigit() and len(query) >= 8:
            releases = editions({"barcode": query}, decision.medium)
        elif decision.artist and title:
            releases = editions({"artist": decision.artist, "release_title": title}, decision.medium,
                                artist=decision.artist, title=title)
        else:
            releases = editions({"q": query}, decision.medium, title=title)
        note = ("Escolha uma edição para adicionar à sua coleção." if releases else
                "Não encontrei essa edição em vinil ou CD. Pode informar o artista e o título?")
        return ChatResponse(reply=(reply + " " + note).strip(), releases=releases)
    return ChatResponse(reply=reply or "Qual artista ou disco você quer conhecer?")


def similar_albums(album: AlbumReference) -> SimilarAlbums:
    seen = {normalize(album.title)}
    results = []
    for suggestion in suggest_similar(album).albums:
        title = normalize(suggestion.title)
        if title and title not in seen and normalize(suggestion.artist):
            seen.add(title)
            results.append(suggestion)
    return SimilarAlbums(albums=results)
