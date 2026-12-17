FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

COPY FarmClaim.slnx ./
COPY FarmClaim.API/*.csproj FarmClaim.API/
COPY FarmClaim.Application/*.csproj FarmClaim.Application/
COPY FarmClaim.Domain/*.csproj FarmClaim.Domain/
COPY FarmClaim.Infrastructure/*.csproj FarmClaim.Infrastructure/
COPY FarmClaim.Migrations.PostgreSql/*.csproj FarmClaim.Migrations.PostgreSql/
RUN dotnet restore FarmClaim.API/FarmClaim.API.csproj

COPY . .
RUN dotnet publish FarmClaim.API/FarmClaim.API.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS runtime
WORKDIR /app

RUN adduser --disabled-password --no-create-home appuser
USER appuser

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://0.0.0.0:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "FarmClaim.API.dll"]
